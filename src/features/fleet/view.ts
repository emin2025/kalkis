import { h } from '../../core/dom';
import { removeById, restoreAt } from '../../core/collection';
import { createId } from '../../core/id';
import { icon, Icons } from '../../core/icons';
import type { Store } from '../../core/storage';
import type { MountedView } from '../../app/types';
import { duyur } from '../../ui/announce';
import { formAlani, type FormAlani } from '../../ui/form-alani';
import { bildir } from '../../ui/toast';
import { dateParts, formatLongDate, type Flight } from '../flightlog/model';
import {
  BATARYA,
  BATARYA_ALANLARI,
  SAGLIK_ADI,
  batteryStatuses,
  fleetSummary,
  formatBatterySpec,
  validateBatteryDraft,
  validateBatteryField,
  type Battery,
  type BatteryDraft,
  type BatteryField,
  type BatteryHealth,
  type BatteryStatus,
} from './model';

export interface FleetViewOptions {
  batteries: Store<Battery[]>;
  flights: Store<Flight[]>;
  now?: () => Date;
  newId?: () => string;
}

const SAGLIK_IKONU: Record<BatteryHealth, (typeof Icons)[keyof typeof Icons]> = {
  saglikli: Icons.CircleCheck,
  yakin: Icons.CircleAlert,
  asildi: Icons.TriangleAlert,
};

/** Filo ekranı: yeni batarya formu, filo özeti ve batarya kartları. */
export function renderFleet({
  batteries,
  flights,
  now = () => new Date(),
  newId = () => createId(),
}: FleetViewOptions): MountedView {
  let denendi = false;
  let yeniId: string | null = null;

  // ——— Form ———
  const alanlar = {} as Record<BatteryField, FormAlani>;

  function alan(
    ad: BatteryField,
    etiket: string,
    girdi: HTMLInputElement | HTMLSelectElement,
    secenekler: { istege?: boolean; ek?: string } = {},
  ): HTMLElement {
    const a = formAlani({ id: `batarya-${ad}`, etiket, girdi, ...secenekler });
    alanlar[ad] = a;
    const denetle = (): void => a.hata(validateBatteryField(ad, taslakOku(), batteries.get()));
    girdi.addEventListener('input', () => {
      if (a.hataVar()) denetle();
    });
    girdi.addEventListener('blur', () => {
      if (denendi || girdi.value.trim() !== '') denetle();
    });
    return a.kap;
  }

  const sayiGirdisi = (placeholder: string): HTMLInputElement =>
    h('input', { attrs: { type: 'text', inputmode: 'numeric', autocomplete: 'off', placeholder } });

  const etiketGirdi = h('input', {
    attrs: {
      type: 'text',
      autocomplete: 'off',
      autocapitalize: 'characters',
      maxlength: BATARYA.etiket + 8,
      placeholder: 'ör. B1',
    },
  });
  const hucreGirdi = h('select', {});
  for (let n = BATARYA.hucreEnAz; n <= BATARYA.hucreEnCok; n++) {
    hucreGirdi.append(h('option', { attrs: { value: n }, text: `${n}S` }));
  }
  const kapasiteGirdi = sayiGirdisi('ör. 5000');
  const oncekiGirdi = sayiGirdisi('Daha önce kullanıldıysa, ör. 20');
  const esikGirdi = sayiGirdisi(String(BATARYA.varsayilanEsik));

  const form = h(
    'form',
    { class: 'form', attrs: { novalidate: true, 'aria-labelledby': 'yeni-batarya-baslik' } },
    h('h2', {
      class: 'form__baslik',
      attrs: { id: 'yeni-batarya-baslik' },
      text: 'Yeni batarya',
    }),
    h(
      'div',
      { class: 'form__satir' },
      alan('label', 'Etiket', etiketGirdi),
      alan('cells', 'Hücre', hucreGirdi),
    ),
    h(
      'div',
      { class: 'form__satir form__satir--esit' },
      alan('capacity', 'Kapasite', kapasiteGirdi, { ek: 'mAh' }),
      alan('cycleLimit', 'Döngü eşiği', esikGirdi),
    ),
    alan('priorCycles', 'Önceki döngü', oncekiGirdi, { istege: true, ek: 'döngü' }),
    h(
      'p',
      { class: 'form__not' },
      icon(Icons.Info, 16),
      h('span', {
        text: 'Defterde bu etiketle kaydedilen her uçuş, bataryanın döngüsünü 1 artırır. Eşiği aşan batarya kırmızıyla işaretlenir.',
      }),
    ),
    h(
      'button',
      { class: 'dugme dugme--birincil dugme--buyuk dugme--tam', attrs: { type: 'submit' } },
      icon(Icons.BatteryPlus, 20),
      h('span', { text: 'Bataryayı ekle' }),
    ),
  );

  function taslakOku(): BatteryDraft {
    return {
      label: etiketGirdi.value,
      cells: hucreGirdi.value,
      capacity: kapasiteGirdi.value,
      priorCycles: oncekiGirdi.value,
      cycleLimit: esikGirdi.value,
    };
  }

  function formuSifirla(): void {
    etiketGirdi.value = '';
    hucreGirdi.value = String(BATARYA.varsayilanHucre);
    kapasiteGirdi.value = '';
    oncekiGirdi.value = '';
    esikGirdi.value = String(BATARYA.varsayilanEsik);
    for (const ad of BATARYA_ALANLARI) alanlar[ad].hata(null);
    denendi = false;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    denendi = true;
    const sonuc = validateBatteryDraft(taslakOku(), batteries.get());
    if (!sonuc.ok) {
      for (const ad of BATARYA_ALANLARI) alanlar[ad].hata(sonuc.errors[ad] ?? null);
      const ilk = BATARYA_ALANLARI.find((ad) => sonuc.errors[ad]);
      if (ilk) alanlar[ilk].girdi.focus();
      duyur(`Batarya eklenmedi: formda ${Object.keys(sonuc.errors).length} hata var.`);
      return;
    }
    const yeni: Battery = { ...sonuc.value, id: newId(), createdAt: now().toISOString() };
    yeniId = yeni.id;
    batteries.update((liste) => [...liste, yeni]);
    formuSifirla();
    duyur(`Batarya eklendi: ${yeni.label}, ${formatBatterySpec(yeni)}.`);
    etiketGirdi.focus();
  });

  // ——— Özet ———
  function ozetKutusu(
    testId: string,
    etiket: string,
    ikon: (typeof Icons)[keyof typeof Icons],
  ): { kutu: HTMLElement; deger: HTMLElement } {
    const deger = h('span', { class: 'ozet__deger num', attrs: { 'data-testid': testId } });
    const kutu = h(
      'div',
      { class: 'ozet__kutu' },
      h('dt', { class: 'ozet__etiket' }, icon(ikon, 16), etiket),
      h('dd', {}, deger),
    );
    return { kutu, deger };
  }
  const ozetToplam = ozetKutusu('filo-toplam', 'Batarya', Icons.BatteryFull);
  const ozetYakin = ozetKutusu('filo-yakin', 'Eşiğe yakın', Icons.CircleAlert);
  const ozetAsildi = ozetKutusu('filo-asildi', 'Eşik aşıldı', Icons.TriangleAlert);
  const ozet = h(
    'dl',
    { class: 'ozet ozet--uclu' },
    ozetToplam.kutu,
    ozetYakin.kutu,
    ozetAsildi.kutu,
  );

  // ——— Liste ———
  const listeBasligi = h('h2', {
    attrs: { id: 'bataryalar-baslik', tabindex: -1 },
    text: 'Bataryalar',
  });
  const listeSayaci = h('span', { class: 'liste-bolumu__sayac num' });
  const liste = h('ul', {
    class: 'bataryalar',
    attrs: { 'aria-labelledby': 'bataryalar-baslik', role: 'list' },
  });
  const bos = h(
    'div',
    { class: 'bos-durum yuzey' },
    h('span', { class: 'bos-durum__ikon' }, icon(Icons.BatteryFull, 26)),
    h('h3', { text: 'Henüz batarya yok' }),
    h('p', {
      text: 'İlk bataryanızı formdan ekleyin. Döngü sayısı uçuş defterinden kendiliğinden hesaplanır.',
    }),
  );

  const element = h(
    'section',
    { class: 'filo-ekrani' },
    h(
      'header',
      { class: 'sayfa-basligi' },
      h('h1', { attrs: { tabindex: -1 }, text: 'Filo' }),
      h('p', {
        text: 'Bataryalarınızı tanımlayın; her birinin döngü sayısı uçuş defterinden hesaplanır, eşiğe yaklaşan batarya uyarılır.',
      }),
    ),
    h(
      'div',
      { class: 'yerlesim' },
      h('div', { class: 'yerlesim__form yuzey' }, form),
      h('div', { class: 'yerlesim__ozet' }, ozet),
      h(
        'section',
        {
          class: 'yerlesim__liste liste-bolumu',
          attrs: { 'aria-labelledby': 'bataryalar-baslik' },
        },
        h('div', { class: 'liste-bolumu__baslik' }, listeBasligi, listeSayaci),
        liste,
        bos,
      ),
    ),
  );

  function sil(id: string): void {
    const sirali = batteryStatuses(batteries.get(), []).map((s) => s.battery);
    const sira = sirali.findIndex((b) => b.id === id);
    const komsu = sirali[sira + 1] ?? sirali[sira - 1];
    const { items, removed } = removeById(batteries.get(), id);
    if (!removed) return;

    batteries.set(items);
    const hedef = komsu
      ? liste.querySelector<HTMLButtonElement>(`[data-id="${CSS.escape(komsu.id)}"] .batarya__sil`)
      : null;
    (hedef ?? listeBasligi).focus();

    bildir({
      mesaj: `${removed.item.label} silindi.`,
      eylem: {
        etiket: 'Geri al',
        calistir: () => {
          batteries.update((b) => restoreAt(b, removed.item, removed.index));
          duyur(`${removed.item.label} geri alındı.`);
        },
      },
    });
  }

  function sonUcus(tarih: string | null): string {
    if (!tarih) return 'Henüz uçmadı';
    const p = dateParts(tarih);
    const buYil = String(now().getFullYear());
    return `Son uçuş: ${p.gun} ${p.ay}${p.yil === buYil ? '' : ` ${p.yil}`}`;
  }

  function kart(s: BatteryStatus): HTMLLIElement {
    const b = s.battery;
    const kalan = 1 - s.usage;
    return h(
      'li',
      {
        class: 'batarya',
        attrs: {
          'data-id': b.id,
          'data-saglik': s.health,
          'data-yeni': b.id === yeniId,
          style: `--kullanim: ${s.usage.toFixed(3)}; --kalan: ${kalan.toFixed(3)}`,
        },
      },
      h(
        'div',
        { class: 'batarya__ust' },
        h(
          'span',
          { class: 'batarya__simge', attrs: { 'aria-hidden': 'true' } },
          h('span', { class: 'batarya__govde' }, h('span', { class: 'batarya__dolgu' })),
          h('span', { class: 'batarya__uc' }),
        ),
        h(
          'div',
          { class: 'batarya__kimlik' },
          h('h3', { class: 'batarya__ad', text: b.label }),
          h('p', { class: 'batarya__ozellik num', text: formatBatterySpec(b) }),
        ),
        h(
          'button',
          {
            class: 'dugme dugme--hayalet dugme--ikon batarya__sil',
            attrs: { type: 'button', 'aria-label': `Bataryayı sil: ${b.label}` },
            on: { click: () => sil(b.id) },
          },
          icon(Icons.Trash2, 18),
        ),
      ),
      h(
        'div',
        { class: 'batarya__dongu' },
        h(
          'p',
          { class: 'batarya__sayi num', attrs: { 'data-testid': 'dongu' } },
          h('strong', { text: String(s.cycles) }),
          h('span', { text: ` / ${b.cycleLimit} döngü` }),
        ),
        h(
          'span',
          { class: 'saglik', attrs: { 'data-saglik': s.health } },
          icon(SAGLIK_IKONU[s.health], 14),
          SAGLIK_ADI[s.health],
        ),
      ),
      h(
        'span',
        { class: 'batarya__cubuk', attrs: { 'aria-hidden': 'true' } },
        h('span', { class: 'batarya__cubuk-dolgu' }),
      ),
      h(
        'p',
        { class: 'batarya__alt' },
        h('span', {
          attrs: { title: s.lastUsed ? formatLongDate(s.lastUsed) : null },
          text: sonUcus(s.lastUsed),
        }),
        s.health === 'asildi'
          ? h('span', { class: 'batarya__oneri', text: 'Kullanımdan kaldırın' })
          : s.flights > 0
            ? h('span', { class: 'num', text: `${s.flights} uçuş` })
            : null,
      ),
    );
  }

  function ciz(): void {
    const durumlar = batteryStatuses(batteries.get(), flights.get());
    const ozetler = fleetSummary(durumlar);

    liste.replaceChildren(...durumlar.map(kart));
    yeniId = null;
    liste.hidden = durumlar.length === 0;
    bos.hidden = durumlar.length > 0;
    listeSayaci.textContent = durumlar.length > 0 ? `${durumlar.length} batarya` : '';

    ozetToplam.deger.textContent = String(ozetler.toplam);
    ozetYakin.deger.textContent = String(ozetler.yakin);
    ozetAsildi.deger.textContent = String(ozetler.asildi);
    ozetYakin.kutu.dataset.ton = ozetler.yakin > 0 ? 'uyari' : '';
    ozetAsildi.kutu.dataset.ton = ozetler.asildi > 0 ? 'tehlike' : '';
  }

  formuSifirla();
  ciz();
  const birak = [batteries.subscribe(ciz), flights.subscribe(ciz)];

  return {
    element,
    destroy: () => birak.forEach((b) => b()),
  };
}
