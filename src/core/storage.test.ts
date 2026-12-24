import { describe, expect, it, vi } from 'vitest';
import { browserStorage, createStore, memoryStorage, type KeyValueStorage } from './storage';

interface Counter {
  n: number;
}
const parseCounter = (raw: unknown): Counter | null =>
  typeof raw === 'object' && raw !== null && typeof (raw as Counter).n === 'number'
    ? { n: (raw as Counter).n }
    : null;

function makeStore(storage: KeyValueStorage = memoryStorage(), onError = vi.fn()) {
  return {
    storage,
    onError,
    store: createStore<Counter>({
      storage,
      key: 'sayac',
      parse: parseCounter,
      initial: () => ({ n: 0 }),
      onError,
    }),
  };
}

describe('createStore', () => {
  it('kayıt yoksa başlangıç değeriyle açılır', () => {
    expect(makeStore().store.get()).toEqual({ n: 0 });
  });

  it('yazılan değeri depoya JSON olarak kaydeder ve yeniden açılışta okur', () => {
    const { storage, store } = makeStore();
    store.set({ n: 5 });
    expect(storage.getItem('sayac')).toBe('{"n":5}');
    expect(makeStore(storage).store.get()).toEqual({ n: 5 });
  });

  it('bozuk JSON veya geçersiz biçimde başlangıç değerine düşer', () => {
    const storage = memoryStorage();
    storage.setItem('sayac', '{bozuk');
    const a = makeStore(storage);
    expect(a.store.get()).toEqual({ n: 0 });
    expect(a.onError).toHaveBeenCalledOnce();

    storage.setItem('sayac', '{"n":"beş"}');
    expect(makeStore(storage).store.get()).toEqual({ n: 0 });
  });

  it('update mevcut değerden yenisini üretir ve aboneleri bilgilendirir', () => {
    const { store } = makeStore();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.update((c) => ({ n: c.n + 1 }));
    expect(store.get()).toEqual({ n: 1 });
    expect(listener).toHaveBeenCalledWith({ n: 1 });

    unsubscribe();
    store.update((c) => ({ n: c.n + 1 }));
    expect(listener).toHaveBeenCalledOnce();
  });

  it('yazma hatasında (kota dolu) değeri bellekte tutar ve hatayı bildirir', () => {
    const storage = memoryStorage();
    storage.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    const { store, onError } = makeStore(storage);
    store.set({ n: 9 });
    expect(store.get()).toEqual({ n: 9 });
    expect(onError).toHaveBeenCalledOnce();
  });

  it('reload başka sekmede yazılan değeri okur', () => {
    const storage = memoryStorage();
    const { store } = makeStore(storage);
    const listener = vi.fn();
    store.subscribe(listener);
    storage.setItem('sayac', '{"n":42}');
    store.reload();
    expect(store.get()).toEqual({ n: 42 });
    expect(listener).toHaveBeenCalledWith({ n: 42 });
  });

  it('varsayılan hata işleyicisi konsola uyarı yazar', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const storage = memoryStorage();
    storage.setItem('k', '{bozuk');
    createStore({ storage, key: 'k', parse: () => null, initial: () => 0 });
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});

/** Web Locks taklidi: kilit isteklerini sıraya alır, `bitir()` deyince sırayla çalıştırır. */
function sahteKilit() {
  const sira: Array<() => void> = [];
  const locks = {
    request: (_ad: string, is: () => unknown) =>
      new Promise((tamam) => sira.push(() => tamam(is()))),
  } as unknown as Pick<LockManager, 'request'>;
  return { locks, bitir: () => sira.splice(0).forEach((is) => is()) };
}

describe('iki sekme aynı depoya yazınca (kart #27)', () => {
  // İki sekme = aynı depoyu paylaşan iki ayrı store; ikisi de diğerinin yazdığını henüz yeniden okumadı.
  const defter = (
    storage: KeyValueStorage,
    locks?: Pick<LockManager, 'request'>,
    onError = vi.fn(),
  ) =>
    createStore<string[]>({
      storage,
      key: 'ucuslar',
      parse: (raw) => (Array.isArray(raw) ? (raw as string[]) : null),
      initial: () => [],
      locks,
      onError,
    });
  const depoda = (storage: KeyValueStorage): unknown =>
    JSON.parse(storage.getItem('ucuslar') ?? '[]');

  it('KK-27.1 iki sekme aynı anda uçuş kaydederse ikisi de defterde kalır', () => {
    const storage = memoryStorage();
    const { locks, bitir } = sahteKilit();
    const sekmeA = defter(storage, locks);
    const sekmeB = defter(storage, locks);

    sekmeA.update((u) => [...u, 'Ece']);
    sekmeB.update((u) => [...u, 'Can']);
    // Kilit sırası gelmeden her sekme kendi kaydını hemen görür.
    expect(sekmeA.get()).toEqual(['Ece']);
    expect(sekmeB.get()).toEqual(['Can']);

    bitir();
    expect(depoda(storage)).toEqual(['Ece', 'Can']);
    expect(sekmeB.get()).toEqual(['Ece', 'Can']);
  });

  it('araya kimse yazmadıysa aboneler yalnız bir kez haberdar edilir (ekran ikinci kez çizilmez)', () => {
    const storage = memoryStorage();
    const { locks, bitir } = sahteKilit();
    const sekme = defter(storage, locks);
    const dinleyici = vi.fn();
    sekme.subscribe(dinleyici);

    sekme.update((u) => [...u, 'Ece']);
    sekme.update((u) => [...u, 'Can']);
    bitir();
    expect(dinleyici).toHaveBeenCalledTimes(2);
    expect(depoda(storage)).toEqual(['Ece', 'Can']);
    expect(sekme.get()).toEqual(['Ece', 'Can']);
  });

  it('başka sekmeden gelen değişiklik, bu sekmenin bekleyen kaydıyla birleşir', () => {
    const storage = memoryStorage();
    const { locks, bitir } = sahteKilit();
    const sekme = defter(storage, locks);

    sekme.update((u) => [...u, 'Can']);
    storage.setItem('ucuslar', '["Ece"]'); // diğer sekme yazdı, storage olayı geldi
    sekme.reload();
    expect(sekme.get()).toEqual(['Ece', 'Can']);

    bitir();
    expect(depoda(storage)).toEqual(['Ece', 'Can']);
  });

  it('set, kilit sırası bekleyen değişiklikleri içeren tam değeri yazar; bekleyen ikinci kez uygulanmaz', () => {
    const storage = memoryStorage();
    const { locks, bitir } = sahteKilit();
    const sekme = defter(storage, locks);

    sekme.update((u) => [...u, 'Ece']);
    sekme.set([...sekme.get(), 'Can']);
    bitir();
    expect(depoda(storage)).toEqual(['Ece', 'Can']);
    expect(sekme.get()).toEqual(['Ece', 'Can']);
  });

  it('kilit yoksa update yine depodaki son hâlin üstüne yazar', () => {
    const storage = memoryStorage();
    const sekmeA = defter(storage);
    const sekmeB = defter(storage);
    sekmeA.update((u) => [...u, 'Ece']);
    sekmeB.update((u) => [...u, 'Can']);
    expect(depoda(storage)).toEqual(['Ece', 'Can']);
  });

  it('kilit isteği reddedilirse bellekteki değer yazılır ve hata bildirilir', async () => {
    const storage = memoryStorage();
    const onError = vi.fn();
    const locks = {
      request: () => Promise.reject(new Error('kilit yok')),
    } as unknown as Pick<LockManager, 'request'>;
    defter(storage, locks, onError).update((u) => [...u, 'Ece']);
    await vi.waitFor(() => expect(depoda(storage)).toEqual(['Ece']));
    expect(onError).toHaveBeenCalledOnce();
  });

  it.each([
    ['kilitsiz', undefined],
    ['kilitli', { request: (_ad: string, is: () => unknown) => Promise.resolve(is()) }],
  ])(
    'depo dolduğunda (%s) update bellekteki değerden devam eder, kayıt kaybolmaz',
    (_ad, kilit) => {
      const ic = memoryStorage();
      let dolu = true;
      const storage: KeyValueStorage = {
        getItem: (k) => ic.getItem(k),
        removeItem: (k) => ic.removeItem(k),
        setItem: (k, v) => {
          if (dolu) throw new Error('QuotaExceededError');
          ic.setItem(k, v);
        },
      };
      const store = defter(storage, kilit as Pick<LockManager, 'request'> | undefined);
      store.update((u) => [...u, 'Ece']);
      store.update((u) => [...u, 'Can']);
      expect(store.get()).toEqual(['Ece', 'Can']);

      dolu = false;
      store.update((u) => [...u, 'Ali']);
      expect(depoda(storage)).toEqual(['Ece', 'Can', 'Ali']);
    },
  );
});

describe('browserStorage', () => {
  it('yazılabilir depoyu olduğu gibi döndürür', () => {
    const storage = memoryStorage();
    expect(browserStorage(() => storage)).toBe(storage);
  });

  it('depo erişimi hata verirse bellek deposuna düşer', () => {
    const fallback = browserStorage(() => {
      throw new Error('SecurityError');
    });
    fallback.setItem('a', '1');
    expect(fallback.getItem('a')).toBe('1');
    fallback.removeItem('a');
    expect(fallback.getItem('a')).toBeNull();
  });
});
