import { browserStorage, createStore, type Store } from '../core/storage';
import {
  emptyState,
  reconcile,
  sanitize,
  type ChecklistGroup,
  type ChecklistState,
} from '../features/checklist/model';
import { sanitizeTemplates, templateFor, type Templates } from '../features/checklist/templates';
import { sanitizeAircraft, type Aircraft } from '../features/fleet/aircraft';
import { sanitizeBatteries, type Battery } from '../features/fleet/model';
import { sanitizeFlights, type Flight } from '../features/flightlog/model';

export const ANAHTARLAR = {
  kontrol: 'kalkis.kontrol.v1',
  ucuslar: 'kalkis.ucuslar.v1',
  bataryalar: 'kalkis.bataryalar.v1',
  ucaklar: 'kalkis.ucaklar.v1',
  sablonlar: 'kalkis.sablonlar.v1',
} as const;

export interface AppStores {
  kontrol: Store<ChecklistState>;
  ucuslar: Store<Flight[]>;
  bataryalar: Store<Battery[]>;
  ucaklar: Store<Aircraft[]>;
  /** Kullanıcının değiştirdiği kontrol listesi şablonları (kart #8). */
  sablonlar: Store<Templates>;
}

/** Süren kontrolün listesi: kontrolün uçak tipine ait (düzenlenmiş olabilecek) şablon. */
export function aktifListe(stores: AppStores): readonly ChecklistGroup[] {
  return templateFor(stores.sablonlar.get(), stores.kontrol.get().type);
}

/** Uygulama durumunu tarayıcı deposuna bağlar; başka sekmedeki değişiklikleri de yansıtır. */
export function createStores(): AppStores {
  const storage = browserStorage(() => window.localStorage);
  // Kontrol durumu, tipinin şablonuna göre okunduğundan şablonlar önce yüklenir.
  const sablonlar = createStore<Templates>({
    storage,
    key: ANAHTARLAR.sablonlar,
    parse: sanitizeTemplates,
    initial: () => ({}),
  });
  const stores: AppStores = {
    sablonlar,
    kontrol: createStore({
      storage,
      key: ANAHTARLAR.kontrol,
      parse: (raw) => sanitize(raw, (tip) => templateFor(sablonlar.get(), tip)),
      initial: () => emptyState(),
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

  // Liste değişince (bu sekmede ya da başka sekmede) artık geçersiz olan onay kalıcı olarak düşer.
  sablonlar.subscribe(() => {
    const once = stores.kontrol.get();
    const sonra = reconcile(once, aktifListe(stores));
    if (sonra !== once) stores.kontrol.set(sonra);
  });

  window.addEventListener('storage', (event) => {
    // Şablonlar önce: kontrol durumu yeniden okunurken güncel listeye göre süzülür.
    if (event.key === null || event.key === ANAHTARLAR.sablonlar) stores.sablonlar.reload();
    if (event.key === null || event.key === ANAHTARLAR.kontrol) stores.kontrol.reload();
    if (event.key === null || event.key === ANAHTARLAR.ucuslar) stores.ucuslar.reload();
    if (event.key === null || event.key === ANAHTARLAR.bataryalar) stores.bataryalar.reload();
    if (event.key === null || event.key === ANAHTARLAR.ucaklar) stores.ucaklar.reload();
  });

  return stores;
}
