import { browserStorage, createStore, type Store } from '../core/storage';
import { VARSAYILAN_LISTE } from '../features/checklist/data';
import { emptyState, sanitize, type ChecklistState } from '../features/checklist/model';
import { sanitizeAircraft, type Aircraft } from '../features/fleet/aircraft';
import { sanitizeBatteries, type Battery } from '../features/fleet/model';
import { sanitizeFlights, type Flight } from '../features/flightlog/model';

export const ANAHTARLAR = {
  kontrol: 'kalkis.kontrol.v1',
  ucuslar: 'kalkis.ucuslar.v1',
  bataryalar: 'kalkis.bataryalar.v1',
  ucaklar: 'kalkis.ucaklar.v1',
} as const;

export interface AppStores {
  kontrol: Store<ChecklistState>;
  ucuslar: Store<Flight[]>;
  bataryalar: Store<Battery[]>;
  ucaklar: Store<Aircraft[]>;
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
    bataryalar: createStore<Battery[]>({
      storage,
      key: ANAHTARLAR.bataryalar,
      parse: sanitizeBatteries,
      initial: () => [],
    }),
    ucaklar: createStore<Aircraft[]>({
      storage,
      key: ANAHTARLAR.ucaklar,
      parse: sanitizeAircraft,
      initial: () => [],
    }),
  };

  window.addEventListener('storage', (event) => {
    if (event.key === null || event.key === ANAHTARLAR.kontrol) stores.kontrol.reload();
    if (event.key === null || event.key === ANAHTARLAR.ucuslar) stores.ucuslar.reload();
    if (event.key === null || event.key === ANAHTARLAR.bataryalar) stores.bataryalar.reload();
    if (event.key === null || event.key === ANAHTARLAR.ucaklar) stores.ucaklar.reload();
  });

  return stores;
}
