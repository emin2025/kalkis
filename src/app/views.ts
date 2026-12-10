import { h } from '../core/dom';
import { icon, Icons } from '../core/icons';
import { VARSAYILAN_LISTE } from '../features/checklist/data';
import { renderChecklist } from '../features/checklist/view';
import type { AppStores } from './stores';
import type { ViewDefinition, ViewRegistry } from './types';

/** Henüz geliştirilmemiş bölümler için yer tutucu görünüm. */
function yakinda(baslik: string, aciklama: string, kart: number): ViewDefinition {
  return {
    title: baslik,
    render: () => ({
      element: h(
        'section',
        {},
        h(
          'header',
          { class: 'sayfa-basligi' },
          h('h1', { attrs: { tabindex: -1 }, text: baslik }),
          h('p', { text: aciklama }),
        ),
        h(
          'div',
          { class: 'yuzey bos-durum' },
          h('span', { class: 'bos-durum__ikon' }, icon(Icons.Clock, 26)),
          h('h2', { text: 'Bu bölüm yapım aşamasında' }),
          h('p', { text: `İş takip panosundaki kart #${kart} ile geliyor.` }),
        ),
      ),
    }),
  };
}

export function createViews(stores: AppStores): ViewRegistry {
  return {
    kontrol: {
      title: 'Uçuş öncesi kontrol',
      render: () => renderChecklist({ store: stores.kontrol, groups: VARSAYILAN_LISTE }),
    },
    defter: yakinda('Uçuş defteri', 'Takımınızın tüm uçuşlarını tek yerde kaydedin.', 2),
  };
}
