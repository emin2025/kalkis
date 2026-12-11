import { KONTROL_BOLUMLERI, renderChecklist } from '../features/checklist/view';
import { FILO_BOLUMLERI, renderFleet } from '../features/fleet/view';
import { renderFlightLog } from '../features/flightlog/view';
import { renderHome } from '../features/home/view';
import { aktifListe, type AppStores } from './stores';
import type { ViewRegistry } from './types';

export function createViews(stores: AppStores): ViewRegistry {
  return {
    ana: {
      title: 'Ana sayfa',
      render: () =>
        renderHome({
          checklist: stores.kontrol,
          flights: stores.ucuslar,
          checklistGroups: () => aktifListe(stores),
        }),
    },
    kontrol: {
      title: 'Uçuş öncesi kontrol',
      altlar: KONTROL_BOLUMLERI,
      render: (alt) => renderChecklist({ store: stores.kontrol, templates: stores.sablonlar, alt }),
    },
    defter: {
      title: 'Uçuş defteri',
      render: () =>
        renderFlightLog({
          store: stores.ucuslar,
          checklist: stores.kontrol,
          checklistGroups: () => aktifListe(stores),
          batteries: stores.bataryalar,
          aircraft: stores.ucaklar,
        }),
    },
    filo: {
      title: 'Filo',
      altlar: FILO_BOLUMLERI,
      render: (alt) =>
        renderFleet({
          aircraft: stores.ucaklar,
          batteries: stores.bataryalar,
          flights: stores.ucuslar,
          alt,
        }),
    },
  };
}
