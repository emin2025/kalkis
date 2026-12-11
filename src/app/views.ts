import { VARSAYILAN_LISTE } from '../features/checklist/data';
import { renderChecklist } from '../features/checklist/view';
import { FILO_BOLUMLERI, renderFleet } from '../features/fleet/view';
import { renderFlightLog } from '../features/flightlog/view';
import { renderHome } from '../features/home/view';
import type { AppStores } from './stores';
import type { ViewRegistry } from './types';

export function createViews(stores: AppStores): ViewRegistry {
  return {
    ana: {
      title: 'Ana sayfa',
      render: () =>
        renderHome({
          checklist: stores.kontrol,
          flights: stores.ucuslar,
          checklistGroups: VARSAYILAN_LISTE,
        }),
    },
    kontrol: {
      title: 'Uçuş öncesi kontrol',
      render: () => renderChecklist({ store: stores.kontrol, groups: VARSAYILAN_LISTE }),
    },
    defter: {
      title: 'Uçuş defteri',
      render: () =>
        renderFlightLog({
          store: stores.ucuslar,
          checklist: stores.kontrol,
          checklistGroups: VARSAYILAN_LISTE,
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
