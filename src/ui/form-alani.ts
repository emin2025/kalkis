import { h, setAttr } from '../core/dom';
import { icon, Icons } from '../core/icons';

export type Girdi = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

export type IpucuTonu = 'bilgi' | 'uyari' | 'tehlike';

export interface FormAlani<G extends Girdi = Girdi> {
  kap: HTMLElement;
  girdi: G;
  /** Hata mesajını gösterir; null gizler. Girdinin aria-invalid durumunu da ayarlar. */
  hata(mesaj: string | null): void;
  hataVar(): boolean;
  /** Alanın altında hata olmayan bir not gösterir (ör. batarya döngüsü); null gizler. */
  ipucu(icerik: string | Node | null, ton?: IpucuTonu): void;
}

export interface FormAlaniSecenekleri<G extends Girdi> {
  id: string;
  etiket: string;
  girdi: G;
  /** İsteğe bağlı alanlar etikette belirtilir ve required olmaz. */
  istege?: boolean;
  /** Girdinin sağında birim (ör. "dk", "mAh"). */
  ek?: string;
}

const IPUCU_IKONU: Record<IpucuTonu, (typeof Icons)[keyof typeof Icons]> = {
  bilgi: Icons.Info,
  uyari: Icons.CircleAlert,
  tehlike: Icons.TriangleAlert,
};

/**
 * Etiketli form alanı: etiket, girdi, (varsa) birim, hata ve ipucu satırı.
 * Hata ve ipucu girdinin açıklamasına (aria-describedby) bağlıdır; ekran okuyucu ikisini de okur.
 */
export function formAlani<G extends Girdi>(o: FormAlaniSecenekleri<G>): FormAlani<G> {
  const hataId = `${o.id}-hata`;
  const ipucuId = `${o.id}-ipucu`;
  const { girdi } = o;
  girdi.id = o.id;
  girdi.classList.add('girdi');
  girdi.setAttribute('aria-describedby', `${hataId} ${ipucuId}`);
  if (!o.istege) girdi.required = true;

  const hataEl = h('p', { class: 'alan__hata', attrs: { id: hataId, hidden: true } });
  const ipucuEl = h('p', { class: 'alan__ipucu', attrs: { id: ipucuId, hidden: true } });

  const kap = h(
    'div',
    { class: 'alan' },
    h(
      'label',
      { class: 'alan__etiket', attrs: { for: o.id } },
      o.etiket,
      o.istege ? h('span', { class: 'alan__istege', text: ' (isteğe bağlı)' }) : null,
    ),
    o.ek
      ? h(
          'div',
          { class: 'alan__ekli' },
          girdi,
          h('span', { class: 'alan__ek', attrs: { 'aria-hidden': 'true' }, text: o.ek }),
        )
      : girdi,
    hataEl,
    ipucuEl,
  );

  return {
    kap,
    girdi,
    hata(mesaj) {
      hataEl.replaceChildren(
        ...(mesaj ? [icon(Icons.CircleAlert, 16), h('span', { text: mesaj })] : []),
      );
      hataEl.hidden = !mesaj;
      setAttr(girdi, 'aria-invalid', Boolean(mesaj));
    },
    hataVar: () => !hataEl.hidden,
    ipucu(icerik, ton = 'bilgi') {
      if (icerik === null) {
        ipucuEl.replaceChildren();
        ipucuEl.hidden = true;
        delete ipucuEl.dataset.ton;
        return;
      }
      ipucuEl.dataset.ton = ton;
      ipucuEl.replaceChildren(
        icon(IPUCU_IKONU[ton], 16),
        typeof icerik === 'string' ? h('span', { text: icerik }) : icerik,
      );
      ipucuEl.hidden = false;
    },
  };
}
