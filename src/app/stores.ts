import { browserStorage, createStore, type Store } from '../core/storage';
import { VARSAYILAN_LISTE } from '../features/checklist/data';
import { emptyState, sanitize, type ChecklistState } from '../features/checklist/model';

export const ANAHTARLAR = {
  kontrol: 'kalkis.kontrol.v1',
} as const;

export interface AppStores {
  kontrol: Store<ChecklistState>;
}

/** Uygulama durumunu tarayıcı deposuna bağlar; başka sekmedeki değişiklikleri de yansıtır. */
export function createStores(): AppStores {
  const storage = browserStorage(() => window.localStorage);
  const stores: AppStores = {
    kontrol: createStore({
      storage,
      key: ANAHTARLAR.kontrol,
      parse: (raw) => sanitize(raw, VARSAYILAN_LISTE),
      initial: emptyState,
    }),
  };

  window.addEventListener('storage', (event) => {
    if (event.key === null || event.key === ANAHTARLAR.kontrol) stores.kontrol.reload();
  });

  return stores;
}
