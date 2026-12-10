import { browserStorage, createStore, type Store } from '../core/storage';
import { VARSAYILAN_LISTE } from '../features/checklist/data';
import { emptyState, sanitize, type ChecklistState } from '../features/checklist/model';
import { sanitizeFlights, type Flight } from '../features/flightlog/model';

export const ANAHTARLAR = {
  kontrol: 'kalkis.kontrol.v1',
  ucuslar: 'kalkis.ucuslar.v1',
} as const;

export interface AppStores {
  kontrol: Store<ChecklistState>;
  ucuslar: Store<Flight[]>;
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
    ucuslar: createStore<Flight[]>({
      storage,
      key: ANAHTARLAR.ucuslar,
      parse: sanitizeFlights,
      initial: () => [],
    }),
  };

  window.addEventListener('storage', (event) => {
    if (event.key === null || event.key === ANAHTARLAR.kontrol) stores.kontrol.reload();
    if (event.key === null || event.key === ANAHTARLAR.ucuslar) stores.ucuslar.reload();
  });

  return stores;
}
