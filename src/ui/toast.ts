import { h } from '../core/dom';

export interface Bildirim {
  mesaj: string;
  eylem?: { etiket: string; calistir: () => void };
  /** Görünür kalma süresi (ms). Fare üzerindeyken veya odak içerdeyken süre durur. */
  sure?: number;
}

let alan: HTMLElement | null = null;
let aktifKapat: (() => void) | null = null;

/** Ekranın altında kısa bir bildirim gösterir; aynı anda tek bildirim olur. Kapatma fonksiyonu döner. */
export function bildir({ mesaj, eylem, sure = 6000 }: Bildirim): () => void {
  aktifKapat?.();
  if (!alan) {
    alan = h('div', { class: 'bildirim-alani' });
    document.body.append(alan);
  }

  const kart = h(
    'div',
    { class: 'bildirim', attrs: { role: 'status' } },
    h('span', { text: mesaj }),
  );
  if (eylem) {
    kart.append(
      h('button', {
        class: 'dugme',
        attrs: { type: 'button' },
        text: eylem.etiket,
        on: {
          click: () => {
            eylem.calistir();
            kapat();
          },
        },
      }),
    );
  }

  let kapandi = false;
  let zamanlayici: ReturnType<typeof setTimeout> | undefined;
  let kalan = sure;
  let baslangic = 0;
  let duraklatildi = false;

  function surdur(): void {
    if (kapandi || !duraklatildi) return;
    duraklatildi = false;
    baslangic = Date.now();
    zamanlayici = setTimeout(kapat, Math.max(kalan, 1500));
  }

  function duraklat(): void {
    if (kapandi || duraklatildi) return;
    duraklatildi = true;
    clearTimeout(zamanlayici);
    kalan -= Date.now() - baslangic;
  }

  function kapat(): void {
    if (kapandi) return;
    kapandi = true;
    clearTimeout(zamanlayici);
    if (aktifKapat === kapat) aktifKapat = null;
    kart.setAttribute('data-cikiyor', '');
    kart.addEventListener('animationend', () => kart.remove(), { once: true });
    setTimeout(() => kart.remove(), 400); // animasyon olmasa da kaldır
  }

  kart.addEventListener('mouseenter', duraklat);
  kart.addEventListener('mouseleave', surdur);
  kart.addEventListener('focusin', duraklat);
  kart.addEventListener('focusout', surdur);

  alan.append(kart);
  aktifKapat = kapat;
  duraklatildi = true;
  surdur();
  return kapat;
}
