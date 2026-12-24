/**
 * Tarayıcı depolaması üzerinde tip güvenli, hataya dayanıklı küçük bir durum deposu.
 *
 * - Bozuk veya eski biçimli veri uygulamayı çökertmez: `parse` null dönerse başlangıç değeri kullanılır.
 * - Depolama kullanılamıyorsa (gizli sekme, kota dolu) bellek içinde çalışmaya devam eder.
 */

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function memoryStorage(): KeyValueStorage {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

/** localStorage gerçekten yazılabiliyorsa onu, değilse bellek deposunu döndürür. */
export function browserStorage(candidate: () => KeyValueStorage): KeyValueStorage {
  try {
    const storage = candidate();
    const probe = '__kalkis_probe__';
    storage.setItem(probe, '1');
    storage.removeItem(probe);
    return storage;
  } catch {
    return memoryStorage();
  }
}

export interface Store<T> {
  get(): T;
  set(value: T): void;
  /**
   * Değeri `fn` ile günceller. `fn` saf olmalı (saat, rastgele sayı vb. dışarıda hesaplanır):
   * kilitli depoda önce ekrandaki değere, sonra kilit alınınca depodaki son hâle uygulanır.
   */
  update(fn: (current: T) => T): void;
  /** Depodaki değeri yeniden okur (ör. başka sekmede değiştiğinde). */
  reload(): void;
  subscribe(listener: (value: T) => void): () => void;
}

export interface StoreOptions<T> {
  storage: KeyValueStorage;
  key: string;
  /** Ham JSON'u doğrular; geçersizse null döner. */
  parse: (raw: unknown) => T | null;
  initial: () => T;
  onError?: (error: unknown) => void;
  /**
   * Sekmeler arası kilit (tarayıcıda `navigator.locks`). Verilirse `update`, kilidi alınca depodaki
   * SON hâli okuyup değişikliği onun üstüne uygular; iki sekme aynı anda yazsa da kayıt kaybolmaz.
   */
  locks?: Pick<LockManager, 'request'> | undefined;
}

export function createStore<T>(options: StoreOptions<T>): Store<T> {
  const {
    storage,
    key,
    parse,
    initial,
    onError = (e) => console.warn('[kalkis] depo', e),
    locks,
  } = options;
  const listeners = new Set<(value: T) => void>();

  function read(): T {
    try {
      const text = storage.getItem(key);
      if (text == null) return initial();
      return parse(JSON.parse(text)) ?? initial();
    } catch (error) {
      onError(error);
      return initial();
    }
  }

  /** Depoya yazıldığı bilinen son değer. */
  let kayitli = read();
  /** Ekrandaki değer: kayıtlı değer + kilit sırası bekleyen değişiklikler. */
  let value = kayitli;
  /** Kilit sırası bekleyen değişiklikler, geliş sırasıyla. */
  let bekleyen: Array<(current: T) => T> = [];
  /** Son yazma depoya ulaştı mı? Kota dolu vb. durumda depo eski kalır, kayıtlı değer bellekte tutulur. */
  let depoGuncel = true;

  function emit(): void {
    for (const listener of listeners) listener(value);
  }

  function yaz(next: T): void {
    kayitli = next;
    try {
      storage.setItem(key, JSON.stringify(next));
      depoGuncel = true;
    } catch (error) {
      // Kota dolu vb.: değer bellekte kalır, kullanıcı çalışmaya devam eder.
      depoGuncel = false;
      onError(error);
    }
  }

  /** Bekleyen değişikliği depodaki SON hâle uygulayıp yazar; ekranı yalnız sonuç farklıysa yeniler. */
  function uygula(fn: (current: T) => T): void {
    const sira = bekleyen.indexOf(fn);
    if (sira < 0) return; // Arada set() bu değişikliği de içeren tam bir değer yazdı.
    bekleyen.splice(sira, 1);
    yaz(fn(depoGuncel ? read() : kayitli));
    const sonra = bekleyen.reduce((v, f) => f(v), kayitli);
    // Araya başka sekme yazmadıysa sonuç ekrandakiyle aynıdır: yeniden çizip odağı bozmaya gerek yok.
    const degisti = JSON.stringify(sonra) !== JSON.stringify(value);
    value = sonra;
    if (degisti) emit();
  }

  return {
    get: () => value,
    set: (next) => {
      bekleyen = []; // Tam değer, ekrandaki bekleyen değişiklikleri zaten içeriyor.
      yaz(next);
      value = next;
      emit();
    },
    update: (fn) => {
      // Başka bir sekme araya yazmış olabilir. Bellekteki kopyanın üstüne yazılırsa "son yazan kazanır"
      // ve diğer sekmenin kaydı sessizce kaybolur (kart #27). Bu yüzden değişiklik depodaki son hâle uygulanır.
      if (!locks) {
        yaz(fn(depoGuncel ? read() : kayitli));
        value = kayitli;
        emit();
        return;
      }
      // Arayüz beklemesin: değişiklik bu sekmede hemen görünür.
      bekleyen.push(fn);
      value = fn(value);
      emit();
      // Kalıcı yazma kilit altında: iki sekme aynı anda kaydederse ikincisi birincinin yazdığını okuyup üstüne ekler.
      locks
        .request(`kalkis:${key}`, () => uygula(fn))
        .catch((error: unknown) => {
          onError(error);
          uygula(fn);
        });
    },
    reload: () => {
      kayitli = read();
      value = bekleyen.reduce((v, f) => f(v), kayitli);
      emit();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
