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
}

export function createStore<T>(options: StoreOptions<T>): Store<T> {
  const {
    storage,
    key,
    parse,
    initial,
    onError = (e) => console.warn('[kalkis] depo', e),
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

  let value = read();

  function emit(): void {
    for (const listener of listeners) listener(value);
  }

  function set(next: T): void {
    value = next;
    try {
      storage.setItem(key, JSON.stringify(next));
    } catch (error) {
      // Kota dolu vb.: değer bellekte kalır, kullanıcı çalışmaya devam eder.
      onError(error);
    }
    emit();
  }

  return {
    get: () => value,
    set,
    update: (fn) => set(fn(value)),
    reload: () => {
      value = read();
      emit();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
