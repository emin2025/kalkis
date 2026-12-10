import { h } from '../core/dom';
import { icon, Icons } from '../core/icons';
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

export function createViews(): ViewRegistry {
  return {
    kontrol: yakinda(
      'Uçuş öncesi kontrol',
      'Kalkıştan önce tüm kritik maddeleri tek tek işaretleyin.',
      1,
    ),
    defter: yakinda('Uçuş defteri', 'Takımınızın tüm uçuşlarını tek yerde kaydedin.', 2),
  };
}
