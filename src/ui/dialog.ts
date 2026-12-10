import { h } from '../core/dom';

export interface OnayIstegi {
  baslik: string;
  metin: string;
  onay: string;
  vazgec?: string;
  tehlikeli?: boolean;
}

let sayac = 0;

/**
 * Erişilebilir onay penceresi (yerel <dialog>): odak içeride tutulur, Esc ve perde tıklaması
 * vazgeçer, kapanınca odak açan öğeye geri döner. Kullanıcı onaylarsa true döner.
 */
export function onayIste(istek: OnayIstegi): Promise<boolean> {
  return new Promise((resolve) => {
    const baslikId = `iletisim-baslik-${++sayac}`;
    const metinId = `iletisim-metin-${sayac}`;
    const vazgec = h('button', {
      class: 'dugme',
      attrs: { type: 'button', autofocus: true },
      text: istek.vazgec ?? 'Vazgeç',
    });
    const onay = h('button', {
      class: `dugme ${istek.tehlikeli ? 'dugme--tehlike' : 'dugme--birincil'}`,
      attrs: { type: 'button' },
      text: istek.onay,
    });
    const dialog = h(
      'dialog',
      { class: 'iletisim', attrs: { 'aria-labelledby': baslikId, 'aria-describedby': metinId } },
      h(
        'div',
        { class: 'iletisim__ic' },
        h('h2', { attrs: { id: baslikId }, text: istek.baslik }),
        h('p', { attrs: { id: metinId }, text: istek.metin }),
        h('div', { class: 'iletisim__eylemler' }, vazgec, onay),
      ),
    );

    let sonuc = false;
    vazgec.addEventListener('click', () => dialog.close());
    onay.addEventListener('click', () => {
      sonuc = true;
      dialog.close();
    });
    // Perdeye (pencerenin dışına) tıklamak vazgeçmek demektir.
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(sonuc);
    });

    document.body.append(dialog);
    dialog.showModal();
  });
}
