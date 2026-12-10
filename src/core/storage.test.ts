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
