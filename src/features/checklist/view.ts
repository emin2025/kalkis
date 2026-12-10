import { h, prefersReducedMotion, setAttr } from '../../core/dom';
import { icon, Icons } from '../../core/icons';
import type { Store } from '../../core/storage';
import type { MountedView } from '../../app/types';
import { duyur } from '../../ui/announce';
import { onayIste } from '../../ui/dialog';
import {
  confirm,
  emptyState,
  formatConfirmedAt,
  groupProgress,
  isChecked,
  isConfirmed,
  missingRequired,
  progress,
  setChecked,
  type ChecklistGroup,
  type ChecklistState,
} from './model';

export interface ChecklistViewOptions {
  store: Store<ChecklistState>;
  groups: readonly ChecklistGroup[];
  now?: () => Date;
}

interface MaddeDom {
  satir: HTMLLIElement;
  girdi: HTMLInputElement;
  zorunlu: boolean;
}

/**
 * Uçuş öncesi kontrol listesi ekranı.
 * DOM bir kez kurulur; durum değiştikçe yalnızca değişen öznitelikler güncellenir
 * (odak ve kaydırma konumu korunur).
 */
export function renderChecklist({
  store,
  groups,
  now = () => new Date(),
}: ChecklistViewOptions): MountedView {
  const maddeler = new Map<string, MaddeDom>();
  const grupSayaclari = new Map<string, HTMLElement>();
  /** Kullanıcı eksikken onaya bastıysa eksikler vurgulanır. */
  let uyarildi = false;

  // ——— Başlık ———
  const sifirlaDugmesi = h(
    'button',
    {
      class: 'dugme dugme--hayalet',
      attrs: { type: 'button' },
      on: { click: () => void sifirla() },
    },
    icon(Icons.RotateCcw, 18),
    h('span', { text: 'Yeni kontrol' }),
  );

  const baslik = h(
    'header',
    { class: 'sayfa-basligi sayfa-basligi--eylemli' },
    h(
      'div',
      { class: 'sayfa-basligi__metin' },
      h('h1', { attrs: { tabindex: -1 }, text: 'Uçuş öncesi kontrol' }),
      h('p', {
        text: 'Kalkıştan önce maddeleri tek tek işaretleyin. Zorunlu maddelerin hepsi tamamlanmadan uçuşa hazır onayı verilemez.',
      }),
    ),
    sifirlaDugmesi,
  );

  // ——— Gruplar ve maddeler ———
  const liste = h('div', { class: 'kontrol__liste' });
  for (const group of groups) {
    const baslikId = `grup-${group.id}`;
    const sayac = h('span', { class: 'grup__sayac num' });
    grupSayaclari.set(group.id, sayac);

    const ul = h('ul', { class: 'grup__maddeler yuzey', attrs: { role: 'list' } });
    for (const item of group.items) {
      const adId = `madde-${item.id}-ad`;
      const ipucuId = `madde-${item.id}-ipucu`;
      const zorunluId = `madde-${item.id}-zorunlu`;
      const aciklayanlar = [item.hint ? ipucuId : '', item.required ? zorunluId : '']
        .filter(Boolean)
        .join(' ');

      const girdi = h('input', {
        class: 'madde__girdi',
        attrs: {
          type: 'checkbox',
          id: `madde-${item.id}`,
          'aria-labelledby': adId,
          'aria-describedby': aciklayanlar || null,
        },
      });
      girdi.addEventListener('change', () => {
        store.update((s) => setChecked(s, groups, item.id, girdi.checked));
      });

      const satir = h(
        'li',
        { class: 'madde', attrs: { 'data-zorunlu': String(item.required) } },
        h(
          'label',
          { class: 'madde__satir' },
          girdi,
          h(
            'span',
            { class: 'madde__kutu', attrs: { 'aria-hidden': 'true' } },
            icon(Icons.Check, 16, 'madde__tik', 3),
          ),
          h(
            'span',
            { class: 'madde__metin' },
            h('span', { class: 'madde__ad', attrs: { id: adId }, text: item.label }),
            item.hint
              ? h('span', { class: 'madde__ipucu', attrs: { id: ipucuId }, text: item.hint })
              : null,
          ),
          item.required
            ? h('span', {
                class: 'etiket madde__zorunlu',
                attrs: { id: zorunluId },
                text: 'Zorunlu',
              })
            : null,
        ),
      );
      maddeler.set(item.id, { satir, girdi, zorunlu: item.required });
      ul.append(satir);
    }

    liste.append(
      h(
        'section',
        { class: 'grup', attrs: { 'aria-labelledby': baslikId } },
        h(
          'div',
          { class: 'grup__baslik' },
          h('h2', { attrs: { id: baslikId }, text: group.title }),
          sayac,
        ),
        ul,
      ),
    );
  }

  // ——— Durum paneli ———
  const sayi = h('span', { class: 'panel__sayi num', attrs: { 'data-testid': 'ilerleme-sayi' } });
  const dolgu = h('span', { class: 'panel__dolgu' });
  const cubuk = h(
    'div',
    {
      class: 'panel__cubuk',
      attrs: { role: 'progressbar', 'aria-label': 'Kontrol ilerlemesi', 'aria-valuemin': 0 },
    },
    dolgu,
  );
  const zorunluSayi = h('dd', { class: 'num', attrs: { 'data-testid': 'zorunlu-sayi' } });
  const onerilenSayi = h('dd', { class: 'num' });
  const durumIkonu = h('span', { class: 'panel__durum-ikon', attrs: { 'aria-hidden': 'true' } });
  const durumMetni = h('span', { attrs: { 'data-testid': 'durum-metni' } });
  const durum = h(
    'p',
    { class: 'panel__durum', attrs: { id: 'kontrol-durumu' } },
    durumIkonu,
    durumMetni,
  );

  const hazirIkonu = h('span', { class: 'panel__hazir-ikon' });
  const hazirDugmesi = h(
    'button',
    {
      class: 'dugme dugme--buyuk panel__hazir',
      // Kilitliyken de etkin kalır: basınca eksik maddeleri gösterir. Durum metni açıklamasıdır.
      attrs: { type: 'button', 'aria-describedby': 'kontrol-durumu' },
      on: { click: hazirTiklandi },
    },
    hazirIkonu,
    h('span', { text: 'Uçuşa hazır' }),
  );
  const defterBaglantisi = h(
    'a',
    { class: 'dugme dugme--buyuk dugme--birincil', attrs: { href: '#/defter', hidden: true } },
    icon(Icons.NotebookPen, 20),
    h('span', { class: 'yalniz-genis', text: 'Uçuşu deftere kaydet' }),
    h('span', { class: 'yalniz-dar', text: 'Deftere kaydet' }),
  );

  const panel = h(
    'aside',
    { class: 'panel', attrs: { 'aria-label': 'Kontrol durumu' } },
    h(
      'div',
      { class: 'panel__ust' },
      h('span', { class: 'panel__etiket', text: 'İlerleme' }),
      sayi,
    ),
    cubuk,
    h(
      'dl',
      { class: 'panel__ozet' },
      h('div', {}, h('dt', { text: 'Zorunlu' }), zorunluSayi),
      h('div', {}, h('dt', { text: 'Önerilen' }), onerilenSayi),
    ),
    durum,
    h('div', { class: 'panel__eylem' }, hazirDugmesi, defterBaglantisi),
  );

  const element = h(
    'section',
    { class: 'kontrol-ekrani' },
    baslik,
    h('div', { class: 'kontrol' }, liste, panel),
  );

  // ——— Davranış ———
  function hazirTiklandi(): void {
    const sonuc = confirm(store.get(), groups, now());
    if (sonuc.ok) {
      store.set(sonuc.state);
      duyur('Uçuşa hazır onayı verildi.');
      defterBaglantisi.focus();
      return;
    }

    uyarildi = true;
    ciz(store.get());
    titret(hazirDugmesi);
    duyur(`${sonuc.missing.length} zorunlu madde eksik. İlk eksik maddeye gidildi.`);

    const ilk = sonuc.missing[0] && maddeler.get(sonuc.missing[0].id);
    if (ilk) {
      ilk.satir.scrollIntoView({
        block: 'center',
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
      ilk.girdi.focus({ preventScroll: true });
    }
  }

  async function sifirla(): Promise<void> {
    const s = store.get();
    if (s.checked.length === 0 && s.confirmedAt === null) return;
    const evet = await onayIste({
      baslik: 'Yeni kontrol başlatılsın mı?',
      metin: 'Tüm işaretler ve uçuşa hazır onayı silinecek. Bu işlem geri alınamaz.',
      onay: 'Listeyi sıfırla',
      tehlikeli: true,
    });
    if (!evet) return;
    uyarildi = false;
    store.set(emptyState());
    duyur('Kontrol listesi sıfırlandı.');
  }

  function ciz(state: ChecklistState): void {
    const p = progress(state, groups);
    const eksikler = missingRequired(state, groups);
    if (eksikler.length === 0) uyarildi = false;
    const onayli = isConfirmed(state, groups);
    const durumAdi = onayli ? 'onayli' : eksikler.length > 0 ? 'eksik' : 'tamam';

    for (const [id, m] of maddeler) {
      const isaretli = isChecked(state, id);
      if (m.girdi.checked !== isaretli) m.girdi.checked = isaretli;
      setAttr(m.satir, 'data-isaretli', isaretli);
      setAttr(m.satir, 'data-eksik', uyarildi && m.zorunlu && !isaretli);
    }

    for (const group of groups) {
      const sayac = grupSayaclari.get(group.id);
      if (!sayac) continue;
      const g = groupProgress(state, group);
      const tamam = g.done === g.total;
      sayac.replaceChildren(
        ...(tamam ? [icon(Icons.CircleCheck, 16)] : []),
        `${g.done}/${g.total}`,
      );
      setAttr(sayac, 'data-tamam', tamam);
      setAttr(sayac, 'aria-label', `${g.total} maddeden ${g.done} tanesi işaretli`);
    }

    sayi.textContent = `${p.done} / ${p.total}`;
    setAttr(cubuk, 'aria-valuemax', p.total);
    setAttr(cubuk, 'aria-valuenow', p.done);
    setAttr(cubuk, 'aria-valuetext', `${p.total} maddeden ${p.done} tanesi işaretli`);
    dolgu.style.transform = `scaleX(${p.total === 0 ? 0 : p.done / p.total})`;
    zorunluSayi.textContent = `${p.requiredDone} / ${p.requiredTotal}`;
    onerilenSayi.textContent = `${p.done - p.requiredDone} / ${p.total - p.requiredTotal}`;

    panel.dataset.durum = durumAdi;
    setAttr(panel, 'data-uyari', uyarildi);

    if (onayli && state.confirmedAt) {
      durumIkonu.replaceChildren(icon(Icons.CircleCheck, 16));
      durumMetni.replaceChildren(
        h('span', { class: 'yalniz-genis', text: 'Uçuşa hazır onaylandı' }),
        h('span', { class: 'yalniz-dar', text: 'Onaylandı' }),
        ` · ${formatConfirmedAt(state.confirmedAt, now())}`,
      );
    } else if (eksikler.length > 0) {
      durumIkonu.replaceChildren(uyarildi ? icon(Icons.CircleAlert, 16) : '');
      durumMetni.replaceChildren(
        ...(uyarildi
          ? [`${eksikler.length} zorunlu madde eksik`]
          : [
              h('span', { class: 'yalniz-genis', text: 'Onay için ' }),
              `${eksikler.length} zorunlu madde kaldı`,
            ]),
      );
    } else {
      durumIkonu.replaceChildren(icon(Icons.CircleCheck, 16));
      durumMetni.replaceChildren(
        h('span', { class: 'yalniz-genis', text: 'Zorunlu maddeler tamam, onay verebilirsiniz' }),
        h('span', { class: 'yalniz-dar', text: 'Zorunlular tamam' }),
      );
    }

    const kilitli = eksikler.length > 0;
    hazirDugmesi.hidden = onayli;
    defterBaglantisi.hidden = !onayli;
    setAttr(hazirDugmesi, 'data-kilitli', kilitli);
    hazirDugmesi.classList.toggle('dugme--basari', !kilitli);
    hazirIkonu.replaceChildren(icon(kilitli ? Icons.Lock : Icons.ShieldCheck, 20));

    setAttr(sifirlaDugmesi, 'aria-disabled', state.checked.length === 0 && !state.confirmedAt);
  }

  ciz(store.get());
  const birak = store.subscribe(ciz);

  return { element, destroy: birak };
}

/** Kilitli düğmeye basıldığını kısa bir yatay sallanmayla anlatır. */
function titret(el: HTMLElement): void {
  el.classList.remove('titre');
  void el.offsetWidth; // animasyonu yeniden başlatmak için yeniden akış
  el.classList.add('titre');
  el.addEventListener('animationend', () => el.classList.remove('titre'), { once: true });
}
