import { h } from '../core/dom';

let bolge: HTMLElement | null = null;

/** Ekran okuyuculara kısa bir durum mesajı okutur (görsel olarak gizli canlı bölge). */
export function duyur(mesaj: string): void {
  if (!bolge) {
    bolge = h('div', { class: 'sr-only', attrs: { role: 'status', 'aria-live': 'polite' } });
    document.body.append(bolge);
  }
  const hedef = bolge;
  // Aynı mesajın tekrar okunması için önce temizle, sonraki karede yaz.
  hedef.textContent = '';
  requestAnimationFrame(() => {
    hedef.textContent = mesaj;
  });
}
