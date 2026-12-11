import { h, prefersReducedMotion, setAttr } from '../../core/dom';
import { icon, Icons } from '../../core/icons';
import { createId } from '../../core/id';
import { routeHref } from '../../core/router';
import type { Store } from '../../core/storage';
import type { MountedView } from '../../app/types';
import { duyur } from '../../ui/announce';
import { onayIste } from '../../ui/dialog';
import { bildir } from '../../ui/toast';
import { UCAK_TIPLERI, typeName, type AircraftType } from '../fleet/aircraft';
import { TIP_SIMGESI } from '../fleet/ortak.view';
import { normalizeText } from '../flightlog/model';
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
  type ChecklistItem,
  type ChecklistState,
} from './model';
import {
  addItem,
  isDefaultTemplate,
  removeItem,
  resetTemplate,
  restoreItem,
  setRequired,
  templateFor,
  validateItemLabel,
  type Templates,
} from './templates';

/** Kontrol ekranının alt adresleri: #/kontrol/duzenle listeyi düzenleme kipinde açar. */
export const KONTROL_BOLUMLERI = ['duzenle'] as const;

export interface ChecklistViewOptions {
  store: Store<ChecklistState>;
  templates: Store<Templates>;
  /** Açılıştaki alt adres; "duzenle" ise liste düzenleme kipinde açılır. */
  alt?: string | null;
  now?: () => Date;
  newId?: () => string;
}

interface MaddeDom {
  satir: HTMLLIElement;
  girdi: HTMLInputElement;
  zorunlu: boolean;
}

const ACIKLAMA = {
  kontrol:
    'Kalkıştan önce maddeleri tek tek işaretleyin. Zorunlu maddelerin hepsi tamamlanmadan uçuşa hazır onayı verilemez.',
  duzen:
    'Madde ekleyin, silin veya zorunlu yapın. Değişiklikler seçili uçak tipinin listesine kendiliğinden kaydedilir.',
} as const;

/**
 * Uçuş öncesi kontrol listesi ekranı (kart #1) ve uçak tipine göre şablonlar (kart #8).
 *
 * Kontrol kipinde DOM bir kez kurulur; işaretler değiştikçe yalnızca öznitelikler güncellenir
 * (odak ve kaydırma konumu korunur). Liste yalnızca tip ya da şablon değişince yeniden kurulur;
 * o zaman da odak, `data-odak` anahtarıyla aynı denetime geri verilir.
 */
export function renderChecklist({
  store,
  templates,
  alt = null,
  now = () => new Date(),
  newId = () => createId(),
}: ChecklistViewOptions): MountedView {
  const maddeler = new Map<string, MaddeDom>();
  const grupSayaclari = new Map<string, HTMLElement>();
  /** Madde ekleme kutularına yazılmış ama eklenmemiş metin; liste yeniden kurulurken korunur. */
  const taslaklar = new Map<string, string>();
  let duzen = alt === 'duzenle';
  /** Kullanıcı eksikken onaya bastıysa eksikler vurgulanır. */
  let uyarildi = false;
  /** Listenin en son hangi tip için kurulduğu: tip değişince liste yeniden kurulur. */
  let kurulanTip: AircraftType | null = null;
  /** Yeni eklenen (veya geri alınan) madde: girişte kısa bir canlandırmayla belirir. */
  let yeniMadde: string | null = null;
  /** Yeniden kurulumdan sonra odaklanacak denetimin `data-odak` anahtarı. */
  let bekleyenOdak: string | null = null;

  const tip = (): AircraftType => store.get().type;
  const liste = (): readonly ChecklistGroup[] => templateFor(templates.get(), tip());

  // ——— Başlık ———
  const duzenleDugmesi = h(
    'button',
    {
      class: 'dugme dugme--hayalet',
      attrs: { type: 'button' },
      on: { click: () => modaGec(true, true) },
    },
    icon(Icons.Pencil, 18),
    h('span', { text: 'Listeyi düzenle' }),
  );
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
  const varsayilanDugmesi = h(
    'button',
    {
      class: 'dugme dugme--hayalet',
      attrs: { type: 'button' },
      on: { click: () => void varsayilanaDon() },
    },
    icon(Icons.RotateCcw, 18),
    h('span', { text: 'Varsayılana döndür' }),
  );
  const aciklama = h('p', {});

  const baslik = h(
    'header',
    { class: 'sayfa-basligi sayfa-basligi--eylemli' },
    h(
      'div',
      { class: 'sayfa-basligi__metin' },
      h('h1', { attrs: { tabindex: -1 }, text: 'Uçuş öncesi kontrol' }),
      aciklama,
    ),
    h(
      'div',
      { class: 'sayfa-basligi__eylemler' },
      duzenleDugmesi,
      sifirlaDugmesi,
      varsayilanDugmesi,
    ),
  );

  // ——— Uçak tipi seçici ———
  const tipGirdileri = new Map<AircraftType, HTMLInputElement>();
  const tipSayilari = new Map<AircraftType, HTMLElement>();
  const gosterge = h('span', { class: 'tip-secici__gosterge', attrs: { 'aria-hidden': 'true' } });
  const tipSecici = h(
    'fieldset',
    { class: 'tip-secici' },
    h('legend', { class: 'tip-secici__baslik', text: 'Uçak tipi' }),
    h(
      'div',
      { class: 'tip-secici__izgara' },
      gosterge,
      ...UCAK_TIPLERI.map(({ id, ad }) => {
        const adId = `kontrol-tipi-${id}`;
        const sayiId = `kontrol-tipi-${id}-sayi`;
        const girdi = h('input', {
          class: 'tip-secenek__girdi',
          attrs: {
            type: 'radio',
            name: 'kontrol-tipi',
            value: id,
            'aria-labelledby': adId,
            'aria-describedby': sayiId,
          },
        });
        girdi.addEventListener('change', () => {
          if (girdi.checked) void tipSec(id);
        });
        tipGirdileri.set(id, girdi);
        const sayi = h('span', { class: 'tip-secenek__sayi num', attrs: { id: sayiId } });
        tipSayilari.set(id, sayi);
        return h(
          'label',
          { class: 'tip-secenek' },
          girdi,
          h(
            'span',
            { class: 'tip-secenek__simge', attrs: { 'aria-hidden': 'true' } },
            icon(TIP_SIMGESI[id], 22),
          ),
          h(
            'span',
            { class: 'tip-secenek__metin' },
            h('span', { class: 'tip-secenek__ad', attrs: { id: adId }, text: ad }),
            sayi,
          ),
        );
      }),
    ),
  );

  // ——— Liste ———
  const listeKabi = h('div', { class: 'kontrol__liste' });

  function kontrolGrubu(group: ChecklistGroup): HTMLElement {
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
        store.update((s) => setChecked(s, liste(), item.id, girdi.checked));
      });

      const satir = h(
        'li',
        {
          class: 'madde',
          attrs: { 'data-zorunlu': String(item.required), 'data-yeni': item.id === yeniMadde },
        },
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

    return grupBolumu(group, baslikId, sayac, ul);
  }

  function duzenGrubu(group: ChecklistGroup): HTMLElement {
    const baslikId = `grup-${group.id}`;
    const sayac = h('span', {
      class: 'grup__sayac num',
      text: `${group.items.length} madde`,
    });

    const ul = h('ul', { class: 'grup__maddeler yuzey', attrs: { role: 'list' } });
    for (const item of group.items) ul.append(duzenSatiri(group, item));
    if (group.items.length === 0) {
      ul.append(h('li', { class: 'grup__bos', text: 'Bu grupta madde yok.' }));
    }
    ul.append(h('li', { class: 'madde-ekle' }, ekleFormu(group)));

    return grupBolumu(group, baslikId, sayac, ul);
  }

  function grupBolumu(
    group: ChecklistGroup,
    baslikId: string,
    sayac: HTMLElement,
    ul: HTMLElement,
  ): HTMLElement {
    return h(
      'section',
      { class: 'grup', attrs: { 'aria-labelledby': baslikId } },
      h(
        'div',
        { class: 'grup__baslik' },
        h('h2', { attrs: { id: baslikId }, text: group.title }),
        sayac,
      ),
      ul,
    );
  }

  function duzenSatiri(group: ChecklistGroup, item: ChecklistItem): HTMLElement {
    const anahtar = h(
      'button',
      {
        class: 'anahtar',
        attrs: {
          type: 'button',
          role: 'switch',
          'aria-checked': String(item.required),
          'aria-label': `Zorunlu: ${item.label}`,
          'data-odak': `zorunlu-${item.id}`,
        },
        on: { click: () => zorunluDegistir(item) },
      },
      h('span', { class: 'anahtar__ray', attrs: { 'aria-hidden': 'true' } }),
      h('span', { class: 'anahtar__metin', attrs: { 'aria-hidden': 'true' }, text: 'Zorunlu' }),
    );
    const sil = h(
      'button',
      {
        class: 'dugme dugme--hayalet dugme--ikon madde__sil',
        attrs: {
          type: 'button',
          'aria-label': `Maddeyi sil: ${item.label}`,
          'data-odak': `sil-${item.id}`,
        },
        on: { click: () => maddeSil(group, item) },
      },
      icon(Icons.Trash2, 18),
    );

    return h(
      'li',
      {
        class: 'madde madde--duzen',
        attrs: { 'data-zorunlu': String(item.required), 'data-yeni': item.id === yeniMadde },
      },
      h(
        'span',
        { class: 'madde__metin' },
        h('span', { class: 'madde__ad', text: item.label }),
        item.hint ? h('span', { class: 'madde__ipucu', text: item.hint }) : null,
      ),
      h('span', { class: 'madde__araclar' }, anahtar, sil),
    );
  }

  function ekleFormu(group: ChecklistGroup): HTMLFormElement {
    const hataId = `ekle-${group.id}-hata`;
    const girdi = h('input', {
      class: 'girdi madde-ekle__girdi',
      attrs: {
        type: 'text',
        placeholder: 'Yeni madde ekle',
        autocomplete: 'off',
        enterkeyhint: 'done',
        'aria-label': `Yeni madde: ${group.title}`,
        'aria-describedby': hataId,
        'data-odak': `ekle-${group.id}`,
        'data-grup': group.id,
      },
    });
    girdi.value = taslaklar.get(group.id) ?? '';
    const hataEl = h('p', { class: 'alan__hata', attrs: { id: hataId, hidden: true } });
    const hata = (mesaj: string | null): void => {
      hataEl.replaceChildren(
        ...(mesaj ? [icon(Icons.CircleAlert, 16), h('span', { text: mesaj })] : []),
      );
      hataEl.hidden = !mesaj;
      setAttr(girdi, 'aria-invalid', Boolean(mesaj));
    };
    girdi.addEventListener('input', () => {
      if (!hataEl.hidden) hata(null);
    });

    return h(
      'form',
      {
        class: 'madde-ekle__form',
        attrs: { novalidate: true },
        on: {
          submit: (event) => {
            event.preventDefault();
            ekle(group, girdi, hata);
          },
        },
      },
      h(
        'div',
        { class: 'madde-ekle__satir' },
        girdi,
        h(
          'button',
          { class: 'dugme', attrs: { type: 'submit' } },
          icon(Icons.Plus, 18),
          h('span', { text: 'Ekle' }),
        ),
      ),
      hataEl,
    );
  }

  function bosListe(): HTMLElement {
    return h(
      'div',
      { class: 'kontrol__bos' },
      h('span', { class: 'kontrol__bos-ikon' }, icon(Icons.ListChecks, 28)),
      h('p', { class: 'kontrol__bos-baslik', text: 'Bu listede madde yok' }),
      h('p', { text: 'Uçuştan önce neleri kontrol edeceğinizi ekleyin.' }),
      h(
        'button',
        {
          class: 'dugme dugme--birincil',
          attrs: { type: 'button' },
          on: { click: () => modaGec(true, true) },
        },
        icon(Icons.Plus, 18),
        h('span', { text: 'Madde ekle' }),
      ),
    );
  }

  /** Listeyi seçili tipin şablonundan ve kipten yeniden kurar; odağı ve taslakları korur. */
  function kur(gecis: boolean): void {
    const aktif = document.activeElement;
    const odak =
      bekleyenOdak ??
      (aktif instanceof HTMLElement && listeKabi.contains(aktif) ? aktif.dataset.odak : null) ??
      null;
    bekleyenOdak = null;
    for (const el of listeKabi.querySelectorAll<HTMLInputElement>('.madde-ekle__girdi')) {
      taslaklar.set(el.dataset.grup ?? '', el.value);
    }

    maddeler.clear();
    grupSayaclari.clear();
    kurulanTip = tip();
    const groups = liste();
    const bolumler = duzen
      ? groups.map(duzenGrubu)
      : groups.filter((g) => g.items.length > 0).map(kontrolGrubu);
    listeKabi.replaceChildren(...(bolumler.length > 0 ? bolumler : [bosListe()]));
    yeniMadde = null;

    if (gecis && !prefersReducedMotion()) {
      listeKabi.classList.remove('kontrol__liste--gecis');
      void listeKabi.offsetWidth; // canlandırmayı yeniden başlatmak için yeniden akış
      listeKabi.classList.add('kontrol__liste--gecis');
    }
    if (odak) {
      listeKabi
        .querySelector<HTMLElement>(`[data-odak="${CSS.escape(odak)}"]`)
        ?.focus({ preventScroll: true });
    }
  }

  // ——— Durum paneli (kontrol kipi) ———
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

  // ——— Düzenleme paneli ———
  const duzenBasligi = h('span', { class: 'panel__sayi' });
  const duzenMadde = h('dd', { class: 'num', attrs: { 'data-testid': 'duzen-madde' } });
  const duzenZorunlu = h('dd', { class: 'num', attrs: { 'data-testid': 'duzen-zorunlu' } });
  const duzenOzeti = h('span', { class: 'num', attrs: { 'data-testid': 'duzen-ozeti' } });
  const duzenPaneli = h(
    'aside',
    { class: 'panel panel--duzen', attrs: { 'aria-label': 'Liste düzenleme' } },
    h(
      'div',
      { class: 'panel__ust' },
      h('span', { class: 'panel__etiket', text: 'Düzenleniyor' }),
      duzenBasligi,
    ),
    h(
      'dl',
      { class: 'panel__ozet' },
      h('div', {}, h('dt', { text: 'Madde' }), duzenMadde),
      h('div', {}, h('dt', { text: 'Zorunlu' }), duzenZorunlu),
    ),
    h(
      'p',
      { class: 'panel__durum' },
      h(
        'span',
        { class: 'panel__durum-ikon', attrs: { 'aria-hidden': 'true' } },
        icon(Icons.Check, 16),
      ),
      h('span', { class: 'yalniz-genis', text: 'Değişiklikler kendiliğinden kaydedilir' }),
      h('span', { class: 'yalniz-dar' }, duzenOzeti),
    ),
    h(
      'div',
      { class: 'panel__eylem' },
      h(
        'button',
        {
          class: 'dugme dugme--buyuk dugme--birincil',
          attrs: { type: 'button' },
          on: { click: () => modaGec(false, true) },
        },
        icon(Icons.Check, 20),
        h('span', { text: 'Bitti' }),
      ),
    ),
  );

  const element = h(
    'section',
    { class: 'kontrol-ekrani' },
    baslik,
    h(
      'div',
      { class: 'kontrol' },
      h('div', { class: 'kontrol__ana' }, tipSecici, listeKabi),
      panel,
      duzenPaneli,
    ),
  );

  // ——— Davranış: kontrol ———
  function hazirTiklandi(): void {
    const sonuc = confirm(store.get(), liste(), now());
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
    store.set(emptyState(store.get().type));
    duyur('Kontrol listesi sıfırlandı.');
  }

  async function tipSec(yeni: AircraftType): Promise<void> {
    const s = store.get();
    if (s.type === yeni) return;
    const ad = typeName(yeni);
    if (s.checked.length > 0 || s.confirmedAt !== null) {
      const evet = await onayIste({
        baslik: 'Uçak tipi değiştirilsin mi?',
        metin: `İşaretler ve uçuşa hazır onayı silinecek; ${ad} listesiyle yeni kontrol başlayacak.`,
        onay: `${ad} listesine geç`,
        tehlikeli: true,
      });
      if (!evet) {
        // Vazgeçildi: seçim eski tipe döner (iletişim penceresi odağı zaten seçiciye geri verir).
        ciz(store.get());
        tipGirdileri.get(store.get().type)?.focus();
        return;
      }
    }
    uyarildi = false;
    store.set(emptyState(yeni));
    const p = progress(store.get(), liste());
    duyur(`${ad} listesi açıldı: ${p.total} madde, ${p.requiredTotal} zorunlu.`);
  }

  // ——— Davranış: düzenleme ———
  function ekle(group: ChecklistGroup, girdi: HTMLInputElement, hata: (m: string | null) => void) {
    const mesaj = validateItemLabel(girdi.value, liste());
    if (mesaj) {
      hata(mesaj);
      girdi.focus();
      return;
    }
    const label = normalizeText(girdi.value);
    const id = `ozel-${newId()}`;
    girdi.value = '';
    yeniMadde = id;
    bekleyenOdak = `ekle-${group.id}`;
    templates.update((t) => addItem(t, tip(), group.id, { id, label, required: false }));
    duyur(`“${label}” ${group.title} grubuna eklendi.`);
  }

  function zorunluDegistir(item: ChecklistItem): void {
    bekleyenOdak = `zorunlu-${item.id}`;
    templates.update((t) => setRequired(t, tip(), item.id, !item.required));
    duyur(`“${item.label}” ${item.required ? 'önerilen' : 'zorunlu'} yapıldı.`);
  }

  function maddeSil(group: ChecklistGroup, item: ChecklistItem): void {
    const sira = group.items.indexOf(item);
    const komsu = group.items[sira + 1] ?? group.items[sira - 1];
    const { templates: sonraki, removed } = removeItem(templates.get(), tip(), item.id);
    if (!removed) return;

    bekleyenOdak = komsu ? `sil-${komsu.id}` : `ekle-${group.id}`;
    templates.set(sonraki);
    bildir({
      mesaj: `“${item.label}” silindi.`,
      eylem: {
        etiket: 'Geri al',
        calistir: () => {
          yeniMadde = removed.item.id;
          templates.update((t) => restoreItem(t, removed));
          duyur(`“${item.label}” geri alındı.`);
        },
      },
    });
  }

  async function varsayilanaDon(): Promise<void> {
    const t = tip();
    if (isDefaultTemplate(templates.get(), t)) return;
    const ad = typeName(t);
    const evet = await onayIste({
      baslik: `${ad} listesi varsayılana dönsün mü?`,
      metin:
        'Eklediğiniz maddeler silinecek, sildikleriniz geri gelecek ve zorunlu işaretleri ilk hâline dönecek.',
      onay: 'Varsayılana döndür',
      tehlikeli: true,
    });
    if (!evet) return;
    templates.update((x) => resetTemplate(x, t));
    duyur(`${ad} listesi varsayılana döndü.`);
  }

  /** Kontrol ↔ düzenleme kipi. Adres #/kontrol/duzenle ile eşlenir (geçmişe yeni kayıt eklemez). */
  function modaGec(yeni: boolean, kullanici: boolean): void {
    if (duzen === yeni) return;
    duzen = yeni;
    uyarildi = false;
    const adres = routeHref('kontrol', duzen ? 'duzenle' : null);
    if (location.hash !== adres) history.replaceState(null, '', adres);
    kipiUygula();
    kur(true);
    ciz(store.get());
    if (!kullanici) return;

    if (duzen) {
      listeKabi.querySelector<HTMLElement>('[data-odak]')?.focus();
      duyur(`${typeName(tip())} listesi düzenleniyor.`);
    } else {
      duzenleDugmesi.focus();
      duyur('Düzenleme bitti; liste kaydedildi.');
    }
  }

  function kipiUygula(): void {
    element.dataset.kip = duzen ? 'duzen' : 'kontrol';
    aciklama.textContent = duzen ? ACIKLAMA.duzen : ACIKLAMA.kontrol;
    duzenleDugmesi.hidden = duzen;
    sifirlaDugmesi.hidden = duzen;
    varsayilanDugmesi.hidden = !duzen;
    panel.hidden = duzen;
    duzenPaneli.hidden = !duzen;
  }

  // ——— Çizim ———
  function tipleriCiz(state: ChecklistState): void {
    UCAK_TIPLERI.forEach(({ id }, i) => {
      const girdi = tipGirdileri.get(id);
      if (girdi && girdi.checked !== (id === state.type)) girdi.checked = id === state.type;
      if (id === state.type) gosterge.style.setProperty('--sira', String(i));
      const p = progress(emptyState(id), templateFor(templates.get(), id));
      const sayac = tipSayilari.get(id);
      if (sayac) sayac.textContent = `${p.total} madde`;
    });
  }

  function ciz(state: ChecklistState): void {
    if (state.type !== kurulanTip) kur(true);
    tipleriCiz(state);
    const groups = liste();
    const p = progress(state, groups);

    if (duzen) {
      duzenBasligi.textContent = `${typeName(state.type)} listesi`;
      duzenMadde.textContent = String(p.total);
      duzenZorunlu.textContent = String(p.requiredTotal);
      duzenOzeti.textContent = `${p.total} madde · ${p.requiredTotal} zorunlu`;
      setAttr(varsayilanDugmesi, 'aria-disabled', isDefaultTemplate(templates.get(), state.type));
      return;
    }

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

  kipiUygula();
  kur(false);
  ciz(store.get());
  const birakDurum = store.subscribe(ciz);
  const birakSablon = templates.subscribe(() => {
    kur(false);
    ciz(store.get());
  });

  return {
    element,
    altDegisti: (yeniAlt) => modaGec(yeniAlt === 'duzenle', false),
    destroy: () => {
      birakDurum();
      birakSablon();
    },
  };
}

/** Kilitli düğmeye basıldığını kısa bir yatay sallanmayla anlatır. */
function titret(el: HTMLElement): void {
  el.classList.remove('titre');
  void el.offsetWidth; // animasyonu yeniden başlatmak için yeniden akış
  el.classList.add('titre');
  el.addEventListener('animationend', () => el.classList.remove('titre'), { once: true });
}
