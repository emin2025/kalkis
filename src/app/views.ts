import { VARSAYILAN_LISTE } from '../features/checklist/data';
import { renderChecklist } from '../features/checklist/view';
import { renderFlightLog } from '../features/flightlog/view';
import type { AppStores } from './stores';
import type { ViewRegistry } from './types';

export function createViews(stores: AppStores): ViewRegistry {
  return {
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
        }),
    },
  };
}
