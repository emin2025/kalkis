import { BAGLANTILAR } from '../../app/baglantilar';
import type { MountedView } from '../../app/types';
import { h, prefersReducedMotion } from '../../core/dom';
import { icon, Icons } from '../../core/icons';
import type { Store } from '../../core/storage';
import { arkaPlanVideosu, type VideoKaynagi } from '../../ui/arkaplan-video';
import { VARSAYILAN_SABLONLAR } from '../checklist/data';
import { allItems, type ChecklistGroup, type ChecklistState } from '../checklist/model';
import { SAGLIK_ADI, batteryHealth, formatBatterySpec, type BatteryHealth } from '../fleet/model';
import {
  BAKIM_ADI,
  UCAK_TIPLERI,
  formatRemaining,
  maintenanceHealth,
  typeName,
  type AircraftType,
  type MaintenanceHealth,
} from '../fleet/aircraft';
import { BAKIM_TONU, BATARYA_TONU, TIP_SIMGESI } from '../fleet/ortak.view';
import { dateParts, formatDuration, localDate, type Flight } from '../flightlog/model';
import { durumSeridi, listeSayilari, sayacDegeri, type DurumKalemi, type DurumKodu } from './model';

export interface HomeOptions {
  checklist: Store<ChecklistState>;
  flights: Store<Flight[]>;
  /** Süren kontrolün listesi (uçak tipine göre şablon); her okumada günceldir. */
  checklistGroups: () => readonly ChecklistGroup[];
  now?: () => Date;
}

const MEDYA = `${import.meta.env.BASE_URL}media/`;
const H264_720 = 'video/mp4; codecs="avc1.64001F"';
const H264_1080 = 'video/mp4; codecs="avc1.640032"';
const VP9 = 'video/webm; codecs="vp9"';
const KUCUK_EKRAN = '(max-width: 900px)';

const SAAT = new Intl.DateTimeFormat('tr-TR', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});
const SAAT_DAKIKA = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' });

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Küçük SVG oluşturucu (h() yalnızca HTML öğeleri kurar). */
function s(tag: string, attrs: Record<string, string | number>, ...cocuklar: Element[]): Element {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [ad, deger] of Object.entries(attrs)) el.setAttribute(ad, String(deger));
  el.append(...cocuklar);
  return el;
}

/** Görünüm ayrılırken çalışacak temizlik işleri (zamanlayıcılar, gözcüler, abonelikler). */
function temizlikKabi(): { ekle: (is: () => void) => void; temizle: () => void } {
  const isler: Array<() => void> = [];
  return {
    ekle: (is) => {
      isler.push(is);
    },
    temizle: () => {
      for (const is of isler.splice(0)) is();
    },
  };
}

/** Sayıyı 0'dan hedefe yavaşlayarak sayar. Hareket azaltma tercihinde doğrudan yazar. */
function say(el: HTMLElement, hedef: number, bicim: (n: number) => string, sure = 900): () => void {
  if (prefersReducedMotion() || hedef === 0) {
    el.textContent = bicim(hedef);
    return () => undefined;
  }
  const baslangic = performance.now();
  let kare = 0;
  const adim = (t: number): void => {
    const oran = (t - baslangic) / sure;
    el.textContent = bicim(sayacDegeri(hedef, oran));
    if (oran < 1) kare = requestAnimationFrame(adim);
  };
  el.textContent = bicim(0);
  kare = requestAnimationFrame(adim);
  return () => cancelAnimationFrame(kare);
}

/** Öğe ekranın belli bir oranına girince/çıkınca haber verir. */
function gorunurluk(
  el: Element,
  gir: () => void,
  cik: () => void = () => undefined,
  esik = 0.3,
): () => void {
  const gozcu = new IntersectionObserver(
    (girdiler) => {
      for (const g of girdiler) {
        if (g.isIntersecting) gir();
        else cik();
      }
    },
    { threshold: esik },
  );
  gozcu.observe(el);
  return () => gozcu.disconnect();
}

function videoKaynaklari(ad: string, buyukVar: boolean): VideoKaynagi[] {
  const k: VideoKaynagi[] = [];
  if (buyukVar) {
    k.push({ src: `${MEDYA}${ad}-720.mp4`, type: H264_720, media: KUCUK_EKRAN });
    k.push({ src: `${MEDYA}${ad}-1080.mp4`, type: H264_1080 });
    k.push({ src: `${MEDYA}${ad}-720.webm`, type: VP9, media: KUCUK_EKRAN });
    k.push({ src: `${MEDYA}${ad}-1080.webm`, type: VP9 });
  } else {
    k.push({ src: `${MEDYA}${ad}-720.mp4`, type: H264_720 });
    k.push({ src: `${MEDYA}${ad}-720.webm`, type: VP9 });
  }
  return k;
}

function okluBaglanti(metin: string, href: string, sinif = 'ok-baglanti'): HTMLAnchorElement {
  return h(
    'a',
    { class: sinif, attrs: { href } },
    h('span', { text: metin }),
    icon(Icons.ArrowRight, 18, 'icon ok-baglanti__ok'),
  );
}

/* ───────────────────────────── Açılış (hero) ───────────────────────────── */

function retikul(): Element {
  const cizgi = (x1: number, y1: number, x2: number, y2: number): Element =>
    s('line', { x1, y1, x2, y2 });
  return s(
    'svg',
    { class: 'hud__retikul', viewBox: '0 0 240 240', 'aria-hidden': 'true', focusable: 'false' },
    s('circle', { cx: 120, cy: 120, r: 34 }),
    cizgi(120, 70, 120, 82),
    cizgi(120, 158, 120, 170),
    cizgi(70, 120, 82, 120),
    cizgi(158, 120, 170, 120),
    s('circle', { class: 'hud__merkez', cx: 120, cy: 120, r: 2 }),
    s(
      'g',
      { class: 'hud__ufuk' },
      cizgi(18, 120, 64, 120),
      cizgi(64, 120, 64, 128),
      cizgi(176, 120, 222, 120),
      cizgi(176, 120, 176, 128),
      cizgi(96, 92, 144, 92),
      cizgi(96, 148, 144, 148),
    ),
  );
}

function irtifaSeridi(): HTMLElement {
  const serit = h('div', { class: 'hud__serit-ic' });
  // Tek, kesintisiz cetvel: CSS onu iki uç arasında yavaşça ileri geri kaydırır
  // (tırmanış / alçalış); başa sarma sıçraması olmaz.
  for (let deger = 200; deger >= 60; deger -= 10) {
    serit.append(h('span', { class: 'hud__cetvel num', text: String(deger) }));
  }
  return h(
    'div',
    { class: 'hud__serit', attrs: { 'aria-hidden': 'true' } },
    h('span', { class: 'hud__serit-baslik', text: 'İRT · m' }),
    h('div', { class: 'hud__serit-pencere' }, serit),
    h('span', { class: 'hud__serit-imlec' }),
  );
}

function hud(
  now: () => Date,
  videoDugmesi: HTMLButtonElement,
  temizlik: ReturnType<typeof temizlikKabi>,
): HTMLElement {
  const saat = h('span', { class: 'hud__saat num' });
  const yaz = (): void => {
    saat.textContent = SAAT.format(now());
  };
  yaz();
  const zamanlayici = window.setInterval(yaz, 1000);
  temizlik.ekle(() => window.clearInterval(zamanlayici));

  return h(
    'div',
    { class: 'hud' },
    h(
      'div',
      { class: 'hud__koseler', attrs: { 'aria-hidden': 'true' } },
      h('span', { class: 'hud__kose hud__kose--su' }),
      h('span', { class: 'hud__kose hud__kose--sa' }),
      h('span', { class: 'hud__kose hud__kose--au' }),
      h('span', { class: 'hud__kose hud__kose--aa' }),
    ),
    h(
      'div',
      { class: 'hud__ust container' },
      h(
        'span',
        { class: 'hud__kayit', attrs: { 'aria-hidden': 'true' } },
        h('span', { class: 'hud__nokta' }),
        'UÇUŞ ÖNCESİ',
      ),
      h(
        'span',
        { class: 'hud__sag' },
        h('span', { attrs: { 'aria-hidden': 'true' } }, saat),
        videoDugmesi,
      ),
    ),
    retikul(),
    irtifaSeridi(),
  );
}

interface DurumSeridi {
  el: HTMLElement;
  guncelle: (kalemler: DurumKalemi[], animasyonlu: boolean) => void;
}

function durumSeridiOlustur(temizlik: ReturnType<typeof temizlikKabi>): DurumSeridi {
  const liste = h('dl', { class: 'telemetri__liste' });
  const degerler = new Map<DurumKodu, { kutu: HTMLElement; deger: HTMLElement }>();

  return {
    el: h(
      'div',
      {
        class: 'telemetri container',
        attrs: { role: 'group', 'aria-label': 'Takımınızın durumu' },
      },
      liste,
    ),
    guncelle(kalemler, animasyonlu) {
      for (const k of kalemler) {
        let hucre = degerler.get(k.kod);
        if (!hucre) {
          const deger = h('dd', {
            class: 'telemetri__deger num',
            attrs: { 'data-testid': `durum-${k.kod}` },
          });
          const kutu = h(
            'div',
            { class: 'telemetri__kalem' },
            h('dt', { class: 'telemetri__etiket', text: k.etiket }),
            deger,
          );
          liste.append(kutu);
          hucre = { kutu, deger };
          degerler.set(k.kod, hucre);
        }
        hucre.kutu.dataset.ton = k.ton;
        if (animasyonlu && k.sayi !== undefined) {
          const sablon = k.deger;
          temizlik.ekle(say(hucre.deger, k.sayi, (n) => sablon.replace(/^\d+/, String(n))));
        } else {
          hucre.deger.textContent = k.deger;
        }
      }
    },
  };
}

function hero(opts: Required<HomeOptions>, temizlik: ReturnType<typeof temizlikKabi>): HTMLElement {
  const video = arkaPlanVideosu({
    kaynaklar: videoKaynaklari('kalkis-hero', true),
    poster: `${MEDYA}kalkis-hero-poster.webp`,
    className: 'hero__video',
    ad: 'Arka plan videosunu',
    preload: 'auto',
  });
  temizlik.ekle(video.destroy);

  const baslik = h('h1', { class: 'hero__baslik', attrs: { id: 'hero-baslik', tabindex: -1 } });
  'Her kalkış eksiksiz bir kontrolle başlar.'.split(' ').forEach((kelime, i) => {
    if (i > 0) baslik.append(' ');
    baslik.append(
      h('span', { class: 'hero__kelime', attrs: { style: `--i: ${i}` }, text: kelime }),
    );
  });

  const seridi = durumSeridiOlustur(temizlik);
  const hesapla = (): DurumKalemi[] =>
    durumSeridi(opts.checklist.get(), opts.checklistGroups(), opts.flights.get(), opts.now());
  seridi.guncelle(hesapla(), true);
  temizlik.ekle(opts.checklist.subscribe(() => seridi.guncelle(hesapla(), false)));
  temizlik.ekle(opts.flights.subscribe(() => seridi.guncelle(hesapla(), false)));

  return h(
    'section',
    { class: 'hero', attrs: { 'aria-labelledby': 'hero-baslik' } },
    h(
      'div',
      { class: 'hero__medya', attrs: { 'aria-hidden': 'true' } },
      video.video,
      h('div', { class: 'hero__karartma' }),
    ),
    hud(opts.now, video.dugme, temizlik),
    h(
      'div',
      { class: 'hero__icerik container' },
      h('p', { class: 'hero__ust', text: 'İHA takımları için saha uygulaması' }),
      baslik,
      h('p', {
        class: 'hero__metin',
        text: 'Uçuş öncesi kontrol listesi ve uçuş defteri tek yerde. Kurulum yok: sahada telefonundan aç, kontrol et, kalk, kaydet.',
      }),
      h(
        'div',
        { class: 'hero__eylemler' },
        h(
          'a',
          {
            class: 'dugme dugme--buyuk dugme--birincil hero__birincil',
            attrs: { href: '#/kontrol' },
          },
          h('span', { text: 'Kontrole başla' }),
          icon(Icons.ArrowRight, 20, 'icon ok-baglanti__ok'),
        ),
        h(
          'a',
          { class: 'dugme dugme--buyuk dugme--cam', attrs: { href: '#/defter' } },
          icon(Icons.NotebookPen, 20),
          h('span', { text: 'Uçuş defteri' }),
        ),
      ),
    ),
    seridi.el,
  );
}

/* ───────────────────────────── Üç adım ───────────────────────────── */

function adimlar(sayilar: ReturnType<typeof listeSayilari>): HTMLElement {
  const adim = (
    no: string,
    ikon: (typeof Icons)[keyof typeof Icons],
    baslik: string,
    metin: string,
    i: number,
  ): HTMLElement =>
    h(
      'li',
      { class: 'adim', attrs: { 'data-belir': true, style: `--gecikme: ${i * 90}ms` } },
      h('span', { class: 'adim__no num', attrs: { 'aria-hidden': 'true' }, text: no }),
      h('span', { class: 'adim__ikon' }, icon(ikon, 24)),
      h('h3', { class: 'adim__baslik', text: baslik }),
      h('p', { class: 'adim__metin', text: metin }),
    );

  return h(
    'section',
    { class: 'bolum', attrs: { 'aria-labelledby': 'adimlar-baslik' } },
    h(
      'div',
      { class: 'container' },
      h(
        'header',
        { class: 'bolum__ust', attrs: { 'data-belir': true } },
        h('p', { class: 'ust-baslik', text: 'Sahada üç adım' }),
        h('h2', {
          class: 'bolum__baslik',
          attrs: { id: 'adimlar-baslik' },
          text: 'Kontrol et. Onayla. Kalk.',
        }),
        h('p', {
          class: 'bolum__metin',
          text: 'Kâğıt liste yok, ezber yok. Kalkış, pilotu her uçuştan önce aynı güvenli sıradan geçirir.',
        }),
      ),
      h(
        'ol',
        { class: 'adim-listesi' },
        adim(
          '01',
          Icons.ListChecks,
          'Kontrol et',
          `${sayilar.grup} grupta ${sayilar.madde} madde: pervaneden failsafe ayarına kadar her şey sırayla.`,
          0,
        ),
        adim(
          '02',
          Icons.ShieldCheck,
          'Onayla',
          `${sayilar.zorunlu} zorunlu madde tamamlanmadan "Uçuşa hazır" onayı verilmez. Onay, saatiyle kaydedilir.`,
          1,
        ),
        adim(
          '03',
          Icons.NotebookPen,
          'Kaydet',
          'Uçuş deftere eklenir; onaylı kontrolle yapılan uçuş "Kontrol listesi tamam" rozeti taşır.',
          2,
        ),
      ),
    ),
  );
}

/* ───────────────────────────── Canlı demolar ───────────────────────────── */

interface Demo {
  el: HTMLElement;
  baslat: () => void;
  durdur: () => void;
  /** Hareket azaltma tercihinde gösterilen, animasyonsuz son durum. */
  sonHal: () => void;
}

function zamanlayicilar(): { bekle: (ms: number, is: () => void) => void; iptal: () => void } {
  let kimlikler: number[] = [];
  return {
    bekle: (ms, is) => {
      kimlikler.push(window.setTimeout(is, ms));
    },
    iptal: () => {
      for (const k of kimlikler) window.clearTimeout(k);
      kimlikler = [];
    },
  };
}

function kontrolDemosu(gruplar: readonly ChecklistGroup[], now: () => Date): Demo {
  const secilen = gruplar
    .slice(0, 2)
    .map((g) => ({ baslik: g.title, maddeler: g.items.slice(0, 3) }));
  const toplam = secilen.reduce((t, g) => t + g.maddeler.length, 0);
  const satirlar: HTMLElement[] = [];

  const govde = h('div', { class: 'mini-govde' });
  for (const grup of secilen) {
    govde.append(h('p', { class: 'mini-grup', text: grup.baslik }));
    const liste = h('ul', { class: 'mini-liste' });
    for (const madde of grup.maddeler) {
      const satir = h(
        'li',
        { class: 'mini-madde' },
        h('span', { class: 'mini-kutu' }, icon(Icons.Check, 13, 'icon', 3)),
        h('span', { class: 'mini-ad', text: madde.label }),
        madde.required ? h('span', { class: 'mini-etiket', text: 'Zorunlu' }) : null,
      );
      satirlar.push(satir);
      liste.append(satir);
    }
    govde.append(liste);
  }

  const sayi = h('span', { class: 'mini-sayi num', text: `0 / ${toplam}` });
  const dolgu = h('span', { class: 'mini-dolgu' });
  const dugmeMetni = h('span', { text: 'Uçuşa hazır' });
  const dugmeIkonu = h('span', { class: 'mini-dugme__ikon' }, icon(Icons.Lock, 14));
  const dugme = h('span', { class: 'mini-dugme' }, dugmeIkonu, dugmeMetni);

  const el = h(
    'div',
    { class: 'telefon', attrs: { 'aria-hidden': 'true' } },
    h(
      'div',
      { class: 'telefon__ekran' },
      h('span', { class: 'telefon__ada' }),
      h(
        'div',
        { class: 'mini-ust' },
        h('span', { class: 'mini-marka' }, icon(Icons.PlaneTakeoff, 13)),
        h('span', { text: 'Uçuş öncesi kontrol' }),
      ),
      govde,
      h(
        'div',
        { class: 'mini-panel' },
        h('span', { class: 'mini-cubuk' }, dolgu),
        h('div', { class: 'mini-panel__alt' }, sayi, dugme),
      ),
    ),
  );

  const z = zamanlayicilar();
  const ayarla = (isaretli: number, onayli: boolean): void => {
    satirlar.forEach((satir, i) => satir.classList.toggle('isaretli', i < isaretli));
    sayi.textContent = `${isaretli} / ${toplam}`;
    dolgu.style.transform = `scaleX(${isaretli / toplam})`;
    dugme.classList.toggle('hazir', onayli);
    dugmeMetni.textContent = onayli ? `Onaylandı · ${SAAT_DAKIKA.format(now())}` : 'Uçuşa hazır';
    dugmeIkonu.replaceChildren(icon(onayli ? Icons.ShieldCheck : Icons.Lock, 14));
  };

  const dongu = (): void => {
    ayarla(0, false);
    for (let i = 1; i <= toplam; i++) z.bekle(600 + i * 560, () => ayarla(i, false));
    const bitis = 600 + toplam * 560 + 450;
    z.bekle(bitis, () => ayarla(toplam, true));
    z.bekle(bitis + 2800, dongu);
  };

  return {
    el,
    baslat: () => {
      z.iptal();
      dongu();
    },
    durdur: z.iptal,
    sonHal: () => ayarla(toplam, true),
  };
}

/* ─── Şablon demosu: uçak tipine göre liste ─── */

/** Demoda gösterilen sıra: VTOL → sabit kanat → multikopter, sonra multikopter listesine ekleme. */
const SABLON_SIRASI: readonly AircraftType[] = ['vtol', 'sabit-kanat', 'multikopter'];
const SABLON_SATIRI = 4;
const SABLON_YENI_MADDE = 'Paraşüt pimi takılı';
const SABLON_HARF_MS = 55;

/**
 * Şablon demosu (kart #8): tip seçicideki gösterge kayar, "Gövde ve yapı" grubunun maddeleri
 * o tipin gerçek hazır listesinden gelir; sonunda listeye yazılarak bir madde eklenir ve zorunlu yapılır.
 */
function sablonDemosu(): Demo {
  const gosterge = h('span', { class: 'sablon-secici__gosterge' });
  const tipler = new Map<AircraftType, HTMLElement>();
  const secici = h(
    'div',
    { class: 'sablon-secici' },
    gosterge,
    ...UCAK_TIPLERI.map(({ id, ad }) => {
      const el = h(
        'span',
        { class: 'sablon-secici__tip' },
        icon(TIP_SIMGESI[id], 16),
        h('span', { text: ad }),
      );
      tipler.set(id, el);
      return el;
    }),
  );
  const satirlar = h('ul', { class: 'mini-liste sablon-satirlar' });
  const maddeSayi = h('strong', { class: 'num' });
  const zorunluSayi = h('strong', { class: 'num' });
  const listeAdi = h('span', { class: 'sablon-panel__ad' });

  const el = h(
    'div',
    { class: 'telefon', attrs: { 'aria-hidden': 'true' } },
    h(
      'div',
      { class: 'telefon__ekran' },
      h('span', { class: 'telefon__ada' }),
      h(
        'div',
        { class: 'mini-ust' },
        h('span', { class: 'mini-marka' }, icon(Icons.ListChecks, 13)),
        h('span', { text: 'Kontrol listesi' }),
      ),
      secici,
      h(
        'div',
        { class: 'mini-govde' },
        h('p', { class: 'mini-grup', text: 'Gövde ve yapı' }),
        satirlar,
      ),
      h(
        'div',
        { class: 'mini-panel sablon-panel' },
        listeAdi,
        h(
          'div',
          { class: 'sablon-panel__sayilar' },
          h('span', {}, maddeSayi, ' madde'),
          h('span', {}, zorunluSayi, ' zorunlu'),
        ),
      ),
    ),
  );

  const z = zamanlayicilar();
  const iptaller: Array<() => void> = [];
  let gosterilen = { madde: 0, zorunlu: 0 };

  const sayilariYaz = (madde: number, zorunlu: number, canli: boolean): void => {
    if (canli) {
      iptaller.push(gecis(maddeSayi, gosterilen.madde, madde, String, 520));
      iptaller.push(gecis(zorunluSayi, gosterilen.zorunlu, zorunlu, String, 520));
    } else {
      maddeSayi.textContent = String(madde);
      zorunluSayi.textContent = String(zorunlu);
    }
    gosterilen = { madde, zorunlu };
  };

  const satir = (ad: string, zorunlu: boolean, sira: number): HTMLElement =>
    h(
      'li',
      { class: 'sablon-satir', attrs: { style: `--i: ${sira}` } },
      h('span', { class: 'mini-ad', text: ad }),
      h('span', { class: `sablon-anahtar${zorunlu ? ' acik' : ''}` }),
    );

  const tipGoster = (tip: AircraftType, canli: boolean): void => {
    const sira = UCAK_TIPLERI.findIndex((t) => t.id === tip);
    gosterge.style.setProperty('--sira', String(sira));
    for (const [id, t] of tipler) t.classList.toggle('secili', id === tip);
    listeAdi.textContent = `${typeName(tip)} listesi`;

    const liste = VARSAYILAN_SABLONLAR[tip];
    const govde = liste.find((g) => g.id === 'govde')?.items.slice(0, SABLON_SATIRI) ?? [];
    const yeni = govde.map((m, i) => satir(m.label, m.required, i));
    if (canli) {
      satirlar.classList.add('cikiyor');
      z.bekle(170, () => {
        satirlar.classList.remove('cikiyor');
        satirlar.replaceChildren(...yeni);
      });
    } else {
      satirlar.replaceChildren(...yeni);
    }
    const sayilar = listeSayilari(liste);
    sayilariYaz(sayilar.madde, sayilar.zorunlu, canli);
  };

  /** Listeye yazılarak madde eklenir; ardından zorunlu anahtarı açılır. */
  const maddeEkle = (canli: boolean): void => {
    const ad = h('span', { class: 'mini-ad' });
    const imlec = h('span', { class: 'sablon-imlec' });
    const anahtar = h('span', { class: 'sablon-anahtar' });
    const yeni = h('li', { class: 'sablon-satir yeni' }, ad, imlec, anahtar);
    satirlar.append(yeni);
    sayilariYaz(gosterilen.madde + 1, gosterilen.zorunlu, canli);

    const zorunluYap = (): void => {
      imlec.remove();
      anahtar.classList.add('acik');
      yeni.classList.add('zorunlu');
      sayilariYaz(gosterilen.madde, gosterilen.zorunlu + 1, canli);
    };
    if (!canli) {
      ad.textContent = SABLON_YENI_MADDE;
      zorunluYap();
      return;
    }
    for (let i = 1; i <= SABLON_YENI_MADDE.length; i++) {
      z.bekle(300 + i * SABLON_HARF_MS, () => {
        ad.textContent = SABLON_YENI_MADDE.slice(0, i);
      });
    }
    z.bekle(300 + SABLON_YENI_MADDE.length * SABLON_HARF_MS + 450, zorunluYap);
  };

  const durdur = (): void => {
    z.iptal();
    for (const iptal of iptaller.splice(0)) iptal();
    satirlar.classList.remove('cikiyor');
  };

  const dongu = (canli: boolean): void => {
    tipGoster(SABLON_SIRASI[0] ?? 'vtol', canli);
    SABLON_SIRASI.slice(1).forEach((tip, i) =>
      z.bekle(1900 + i * 2400, () => tipGoster(tip, true)),
    );
    const ekleme = 1900 + (SABLON_SIRASI.length - 1) * 2400;
    z.bekle(ekleme, () => maddeEkle(true));
    z.bekle(ekleme + 4200, () => dongu(true));
  };

  tipGoster(SABLON_SIRASI[0] ?? 'vtol', false);
  return {
    el,
    baslat: () => {
      durdur();
      dongu(false);
    },
    durdur,
    sonHal: () => {
      tipGoster('multikopter', false);
      maddeEkle(false);
    },
  };
}

interface DemoUcusu {
  gunOnce: number;
  ucak: string;
  gorev: string;
  pilot: string;
  dakika: number;
  rozet: boolean;
}

const DEFTER_TABANI: DemoUcusu[] = [
  { gunOnce: 9, ucak: 'VTOL-1', gorev: 'Test', pilot: 'Ayşe Yılmaz', dakika: 14, rozet: true },
  { gunOnce: 6, ucak: 'Quad-F4', gorev: 'Eğitim', pilot: 'Mehmet Kaya', dakika: 22, rozet: false },
];
const DEFTER_SIRASI: DemoUcusu[] = [
  { gunOnce: 2, ucak: 'VTOL-1', gorev: 'Görev', pilot: 'Ayşe Yılmaz', dakika: 35, rozet: true },
  {
    gunOnce: 1,
    ucak: 'Sabit kanat',
    gorev: 'Test',
    pilot: 'Zeynep Arslan',
    dakika: 26,
    rozet: false,
  },
  { gunOnce: 0, ucak: 'VTOL-1', gorev: 'Yarışma', pilot: 'Zeynep Arslan', dakika: 18, rozet: true },
];
const GORUNEN_SATIR = 3;

function defterDemosu(now: () => Date): Demo {
  const liste = h('ol', { class: 'mini-ucuslar' });
  const toplamUcus = h('strong', { class: 'num', text: '0' });
  const toplamSure = h('strong', { class: 'num', text: '0 dk' });

  const tarih = (gunOnce: number): { gun: string; ay: string } => {
    const d = now();
    d.setDate(d.getDate() - gunOnce);
    return dateParts(localDate(d));
  };

  const satir = (u: DemoUcusu): HTMLElement => {
    const t = tarih(u.gunOnce);
    return h(
      'li',
      { class: 'mini-ucus' },
      h(
        'span',
        { class: 'mini-tarih' },
        h('b', { class: 'num', text: t.gun }),
        h('span', { text: t.ay }),
      ),
      h(
        'span',
        { class: 'mini-ucus__govde' },
        h(
          'span',
          { class: 'mini-ucus__ust' },
          h('b', { text: u.ucak }),
          h('span', { class: 'mini-gorev', text: u.gorev }),
          u.rozet
            ? h(
                'span',
                { class: 'mini-rozet' },
                icon(Icons.ShieldCheck, 12),
                'Kontrol listesi tamam',
              )
            : null,
        ),
        h('span', { class: 'mini-ucus__meta', text: `Pilot: ${u.pilot}` }),
      ),
      h('span', { class: 'mini-ucus__sure num', text: formatDuration(u.dakika) }),
    );
  };

  let kayitli: DemoUcusu[] = [];
  const toplamlariYaz = (): void => {
    toplamUcus.textContent = String(kayitli.length);
    toplamSure.textContent = formatDuration(kayitli.reduce((t, u) => t + u.dakika, 0));
  };
  const tabanaDon = (): void => {
    kayitli = [...DEFTER_TABANI];
    liste.replaceChildren(...[...DEFTER_TABANI].reverse().map(satir));
    toplamlariYaz();
  };
  const ekle = (u: DemoUcusu, animasyonlu: boolean): void => {
    kayitli.push(u);
    const yeni = satir(u);
    // FLIP: eski satırların yerini ölç, ekle, aradaki farkı kayarak kapat (zıplama olmasın).
    const onceki = new Map(
      [...liste.children].map((c) => [c as HTMLElement, c.getBoundingClientRect().top]),
    );
    if (animasyonlu) yeni.classList.add('yeni');
    liste.prepend(yeni);
    if (animasyonlu) {
      for (const [c, ust] of onceki) {
        const fark = ust - c.getBoundingClientRect().top;
        if (fark !== 0) {
          c.animate([{ transform: `translateY(${fark}px)` }, { transform: 'none' }], {
            duration: 520,
            easing: 'cubic-bezier(0.25, 1, 0.5, 1)',
          });
        }
      }
    }
    const fazla = [...liste.children].slice(GORUNEN_SATIR) as HTMLElement[];
    for (const eski of fazla) {
      if (!animasyonlu) {
        eski.remove();
        continue;
      }
      eski.classList.add('gidiyor');
      eski.addEventListener('animationend', () => eski.remove(), { once: true });
    }
    toplamlariYaz();
  };

  const el = h(
    'div',
    { class: 'pencere', attrs: { 'aria-hidden': 'true' } },
    h(
      'div',
      { class: 'pencere__ust' },
      h('span', { class: 'pencere__noktalar' }, h('i'), h('i'), h('i')),
      h('span', { class: 'pencere__adres', text: 'emin2025.github.io/kalkis/#/defter' }),
    ),
    h(
      'div',
      { class: 'pencere__govde' },
      h(
        'div',
        { class: 'mini-ozet' },
        h('span', { class: 'mini-kutucuk' }, h('span', { text: 'Toplam uçuş' }), toplamUcus),
        h('span', { class: 'mini-kutucuk' }, h('span', { text: 'Toplam süre' }), toplamSure),
      ),
      h('p', { class: 'mini-grup', text: 'Uçuşlar' }),
      liste,
    ),
  );

  const z = zamanlayicilar();
  const dongu = (): void => {
    tabanaDon();
    DEFTER_SIRASI.forEach((u, i) => z.bekle(1400 + i * 2600, () => ekle(u, true)));
    z.bekle(1400 + DEFTER_SIRASI.length * 2600 + 1600, dongu);
  };
  tabanaDon();

  return {
    el,
    baslat: () => {
      z.iptal();
      dongu();
    },
    durdur: z.iptal,
    sonHal: () => {
      tabanaDon();
      for (const u of DEFTER_SIRASI) ekle(u, false);
    },
  };
}

interface DemoBataryasi {
  etiket: string;
  hucre: number;
  kapasite: number;
  baslangic: number;
}

const FILO_BATARYALARI: DemoBataryasi[] = [
  { etiket: 'B1', hucre: 4, kapasite: 5000, baslangic: 38 },
  { etiket: 'B2', hucre: 4, kapasite: 5000, baslangic: 119 },
  { etiket: 'B3', hucre: 6, kapasite: 10000, baslangic: 150 },
];
/** Sırayla kaydedilen uçuşlar: hangi bataryayla, hangi uçakla. */
const FILO_UCUSLARI: Array<{ batarya: number; ucak: string }> = [
  { batarya: 0, ucak: 'Quad-F4' },
  { batarya: 1, ucak: 'VTOL-1' },
  { batarya: 2, ucak: 'VTOL-1' },
];
const FILO_ESIGI = 150;

const SAGLIK_SIMGESI: Record<BatteryHealth, (typeof Icons)[keyof typeof Icons]> = {
  saglikli: Icons.CircleCheck,
  yakin: Icons.CircleAlert,
  asildi: Icons.TriangleAlert,
};

/**
 * Filo demosu: defterde kaydedilen her uçuş, kullanılan bataryanın döngüsünü 1 artırır.
 * B2 eşiğe yaklaşınca sarıya, B3 eşiği aşınca kırmızıya döner (eşik kuralı gerçek modelden).
 */
function filoDemosu(): Demo {
  const kartlar = FILO_BATARYALARI.map((b) => {
    const sayi = h('b', { class: 'num' });
    const hap = h('span', { class: 'durum-hapi' });
    const arti = h('span', { class: 'mini-batarya__arti num', text: '+1' });
    const kart = h(
      'li',
      { class: 'mini-batarya' },
      h(
        'span',
        { class: 'batarya__simge' },
        h('span', { class: 'batarya__govde' }, h('span', { class: 'batarya__dolgu' })),
        h('span', { class: 'batarya__uc' }),
      ),
      h(
        'span',
        { class: 'mini-batarya__kimlik' },
        h('b', { text: b.etiket }),
        h('span', {
          class: 'num',
          text: formatBatterySpec({ cells: b.hucre, capacityMah: b.kapasite }),
        }),
      ),
      h(
        'span',
        { class: 'mini-batarya__sag' },
        h('span', { class: 'mini-batarya__dongu' }, sayi, ` / ${FILO_ESIGI}`),
        hap,
      ),
      h('span', { class: 'filo-kart__cubuk' }, h('span', { class: 'filo-kart__cubuk-dolgu' })),
      arti,
    );
    const yaz = (dongu: number): void => {
      const saglik = batteryHealth(dongu, FILO_ESIGI);
      const kullanim = Math.min(dongu / FILO_ESIGI, 1);
      kart.dataset.saglik = saglik;
      kart.dataset.ton = BATARYA_TONU[saglik];
      kart.style.setProperty('--kullanim', kullanim.toFixed(3));
      kart.style.setProperty('--kalan', (1 - kullanim).toFixed(3));
      sayi.textContent = String(dongu);
      hap.dataset.ton = BATARYA_TONU[saglik];
      hap.replaceChildren(icon(SAGLIK_SIMGESI[saglik], 12), SAGLIK_ADI[saglik]);
    };
    return { kart, arti, yaz, baslangic: b.baslangic, etiket: b.etiket };
  });

  const bildirimMetni = h('span', { class: 'num' });
  const bildirim = h(
    'span',
    { class: 'filo-demo__bildirim' },
    h('span', { class: 'filo-demo__bildirim-ikon' }, icon(Icons.NotebookPen, 12)),
    h('b', { text: 'Yeni uçuş' }),
    bildirimMetni,
  );

  const el = h(
    'div',
    { class: 'filo-demo', attrs: { 'aria-hidden': 'true' } },
    h(
      'div',
      { class: 'filo-demo__baslik' },
      h('span', { class: 'mini-marka' }, icon(Icons.Drone, 13)),
      h('span', { text: 'Bataryalar' }),
      bildirim,
    ),
    h('ul', { class: 'filo-demo__liste' }, ...kartlar.map((k) => k.kart)),
  );

  const z = zamanlayicilar();
  const sifirla = (): void => {
    for (const k of kartlar) k.yaz(k.baslangic);
    bildirim.classList.remove('gorunur');
  };
  const ucus = (i: number, animasyonlu: boolean): void => {
    const u = FILO_UCUSLARI[i] as (typeof FILO_UCUSLARI)[number];
    const k = kartlar[u.batarya] as (typeof kartlar)[number];
    k.yaz(k.baslangic + 1);
    if (!animasyonlu) return;
    bildirimMetni.textContent = `· ${u.ucak} · ${k.etiket}`;
    bildirim.classList.remove('gorunur');
    void bildirim.offsetWidth; // animasyonu yeniden başlat
    bildirim.classList.add('gorunur');
    k.kart.classList.remove('vurgu');
    void k.kart.offsetWidth;
    k.kart.classList.add('vurgu');
  };
  const dongu = (): void => {
    sifirla();
    FILO_UCUSLARI.forEach((_, i) => z.bekle(1200 + i * 2400, () => ucus(i, true)));
    z.bekle(1200 + FILO_UCUSLARI.length * 2400 + 1800, dongu);
  };
  sifirla();

  return {
    el,
    baslat: () => {
      z.iptal();
      dongu();
    },
    durdur: z.iptal,
    sonHal: () => {
      sifirla();
      FILO_UCUSLARI.forEach((_, i) => ucus(i, false));
    },
  };
}

/** Metindeki sayıyı bir değerden diğerine yumuşakça taşır (yavaşlayarak). */
function gecis(
  el: HTMLElement,
  bas: number,
  son: number,
  bicim: (n: number) => string,
  sure = 900,
): () => void {
  const t0 = performance.now();
  let kare = 0;
  const adim = (t: number): void => {
    const oran = (t - t0) / sure;
    el.textContent = bicim(bas + sayacDegeri(son - bas, oran));
    if (oran < 1) kare = requestAnimationFrame(adim);
  };
  kare = requestAnimationFrame(adim);
  return () => cancelAnimationFrame(kare);
}

/* ─── Bakım demosu: kadran ─── */

const BAKIM_ARALIGI = 10; // saat
const BAKIM_BASLANGIC = 370; // dk: 6 sa 10 dk
/** Sırayla kaydedilen uçuşların süreleri (dk): 425 → 485 (yaklaşıyor) → 555 → 620 (zamanı). */
const BAKIM_UCUSLARI = [55, 60, 70, 65];
const KADRAN_CENTIGI = 30;
const KADRAN_ACISI = 270;

const BAKIM_SIMGESI: Record<MaintenanceHealth, (typeof Icons)[keyof typeof Icons]> = {
  uygun: Icons.CircleCheck,
  yakin: Icons.CircleAlert,
  zamani: Icons.TriangleAlert,
};

/**
 * Bakım demosu: defterden gelen her uçuş, kadrandaki çentikleri yakar. Aralığın %80'inde sarıya,
 * dolunca kırmızıya döner (kural gerçek modelden); "Bakım yapıldı" dokunuşuyla kadran söner.
 */
function bakimDemosu(): Demo {
  const centikler = Array.from({ length: KADRAN_CENTIGI }, (_, i) => {
    const aci = -KADRAN_ACISI / 2 + (KADRAN_ACISI * i) / (KADRAN_CENTIGI - 1);
    return h('span', { class: 'kadran__centik', attrs: { style: `--aci: ${aci.toFixed(2)}deg` } });
  });
  const sure = h('b', { class: 'kadran__sure num' });
  const kalan = h('span', { class: 'bakim-demo__kalan' });
  const hap = h('span', { class: 'durum-hapi' });
  const sonBakim = h('span');
  const dugme = h(
    'span',
    { class: 'dugme bakim-demo__dugme' },
    icon(Icons.Wrench, 14),
    h('span', { text: 'Bakım yapıldı' }),
  );
  const bildirimMetni = h('span', { class: 'num' });
  const bildirim = h(
    'span',
    { class: 'filo-demo__bildirim' },
    h('span', { class: 'filo-demo__bildirim-ikon' }, icon(Icons.NotebookPen, 12)),
    h('b', { text: 'Yeni uçuş' }),
    bildirimMetni,
  );

  const el = h(
    'div',
    { class: 'filo-demo bakim-demo', attrs: { 'aria-hidden': 'true' } },
    h(
      'div',
      { class: 'filo-demo__baslik' },
      h('span', { class: 'mini-marka' }, icon(Icons.Vtol, 14)),
      h('span', { text: 'VTOL-1' }),
      bildirim,
    ),
    h(
      'div',
      { class: 'kadran' },
      ...centikler,
      h(
        'div',
        { class: 'kadran__orta' },
        h('span', { class: 'kadran__onay' }, icon(Icons.Check, 14, 'icon', 3)),
        sure,
        h('span', { class: 'kadran__aralik num', text: `/ ${BAKIM_ARALIGI} sa` }),
      ),
    ),
    h('div', { class: 'bakim-demo__durum' }, hap, kalan),
    h('div', { class: 'bakim-demo__alt' }, sonBakim, dugme),
  );

  const z = zamanlayicilar();
  let dk = BAKIM_BASLANGIC;
  let yanan = 0;
  let sayaciDurdur: () => void = () => undefined;

  const yaz = (yeni: number, animasyonlu: boolean): void => {
    const onceki = dk;
    dk = yeni;
    const saglik = maintenanceHealth(yeni, BAKIM_ARALIGI);
    const ton = BAKIM_TONU[saglik];
    el.dataset.ton = ton;
    hap.dataset.ton = ton;
    hap.replaceChildren(icon(BAKIM_SIMGESI[saglik], 12), BAKIM_ADI[saglik]);
    kalan.textContent = formatRemaining(BAKIM_ARALIGI * 60 - yeni);

    // Çentikler sırayla yanar; sönerken uçtan başa doğru söner.
    const hedef = Math.min(
      KADRAN_CENTIGI,
      Math.round((yeni / (BAKIM_ARALIGI * 60)) * KADRAN_CENTIGI),
    );
    centikler.forEach((c, i) => {
      const gecikme = !animasyonlu ? 0 : hedef >= yanan ? (i - yanan) * 30 : (yanan - 1 - i) * 14;
      c.style.setProperty('--gecikme', `${Math.max(gecikme, 0)}ms`);
      c.classList.toggle('yanik', i < hedef);
    });
    yanan = hedef;

    sayaciDurdur();
    sayaciDurdur = () => undefined;
    if (animasyonlu) sayaciDurdur = gecis(sure, onceki, yeni, formatDuration);
    else sure.textContent = formatDuration(yeni);
  };

  const sifirla = (): void => {
    el.classList.remove('bakildi');
    dugme.classList.remove('basildi');
    bildirim.classList.remove('gorunur');
    sonBakim.textContent = 'Son bakım: 1 Ara';
    yaz(BAKIM_BASLANGIC, false);
  };

  const ucus = (i: number, animasyonlu: boolean): void => {
    const sureDk = BAKIM_UCUSLARI[i] as number;
    yaz(dk + sureDk, animasyonlu);
    if (!animasyonlu) return;
    bildirimMetni.textContent = `· ${formatDuration(sureDk)}`;
    bildirim.classList.remove('gorunur');
    void bildirim.offsetWidth; // animasyonu yeniden başlat
    bildirim.classList.add('gorunur');
  };

  const bakim = (): void => {
    dugme.classList.add('basildi');
    z.bekle(280, () => {
      sonBakim.textContent = 'Son bakım: bugün';
      el.classList.add('bakildi');
      yaz(0, true);
    });
  };

  const dongu = (): void => {
    sifirla();
    BAKIM_UCUSLARI.forEach((_, i) => z.bekle(1000 + i * 2000, () => ucus(i, true)));
    const sonUcus = 1000 + (BAKIM_UCUSLARI.length - 1) * 2000;
    z.bekle(sonUcus + 2000, bakim);
    z.bekle(sonUcus + 2000 + 3400, dongu);
  };
  sifirla();

  return {
    el,
    baslat: () => {
      z.iptal();
      dongu();
    },
    durdur: () => {
      z.iptal();
      sayaciDurdur();
    },
    // Hareket azaltmada en öğretici an: aralık doldu, düğme kırmızı.
    sonHal: () => {
      sifirla();
      BAKIM_UCUSLARI.forEach((_, i) => ucus(i, false));
    },
  };
}

function demoyuBagla(demo: Demo, temizlik: ReturnType<typeof temizlikKabi>): void {
  if (prefersReducedMotion()) {
    demo.sonHal();
    return;
  }
  temizlik.ekle(gorunurluk(demo.el, demo.baslat, demo.durdur, 0.35));
  temizlik.ekle(demo.durdur);
}

function ozellik(secenek: {
  id: string;
  ustBaslik: string;
  baslik: string;
  metin: string;
  maddeler: string[];
  baglanti: { metin: string; href: string };
  gorsel: HTMLElement;
  /** Geniş görsel (pencere): rozetler görselin üstüne değil, dışına yerleşir. */
  genis?: boolean;
  ters?: boolean;
  rozetler: Array<{ ikon: (typeof Icons)[keyof typeof Icons]; metin: string }>;
}): HTMLElement {
  const sahne = h(
    'div',
    {
      class: `ozellik__sahne${secenek.genis ? ' ozellik__sahne--genis' : ''}`,
      attrs: { 'data-belir': true },
    },
    h('span', { class: 'ozellik__isik', attrs: { 'aria-hidden': 'true' } }),
    secenek.gorsel,
    ...secenek.rozetler.map((r, i) =>
      h(
        'span',
        { class: `yuzen-rozet yuzen-rozet--${i + 1}`, attrs: { 'aria-hidden': 'true' } },
        h('span', { class: 'yuzen-rozet__ikon' }, icon(r.ikon, 16)),
        r.metin,
      ),
    ),
  );

  return h(
    'section',
    {
      class: `bolum ozellik${secenek.ters ? ' ozellik--ters' : ''}`,
      attrs: { 'aria-labelledby': `${secenek.id}-baslik` },
    },
    h(
      'div',
      { class: 'container ozellik__izgara' },
      h(
        'div',
        { class: 'ozellik__metin', attrs: { 'data-belir': true } },
        h('p', { class: 'ust-baslik', text: secenek.ustBaslik }),
        h('h2', {
          class: 'bolum__baslik',
          attrs: { id: `${secenek.id}-baslik` },
          text: secenek.baslik,
        }),
        h('p', { class: 'bolum__metin', text: secenek.metin }),
        h(
          'ul',
          { class: 'tik-listesi' },
          ...secenek.maddeler.map((m) =>
            h(
              'li',
              {},
              h('span', { class: 'tik-listesi__ikon' }, icon(Icons.Check, 14, 'icon', 2.5)),
              m,
            ),
          ),
        ),
        okluBaglanti(secenek.baglanti.metin, secenek.baglanti.href),
      ),
      sahne,
    ),
  );
}

/* ───────────────────────────── Video bandı ───────────────────────────── */

function bant(
  sayilar: ReturnType<typeof listeSayilari>,
  temizlik: ReturnType<typeof temizlikKabi>,
): HTMLElement {
  const video = arkaPlanVideosu({
    kaynaklar: videoKaynaklari('kalkis-dron', false),
    poster: `${MEDYA}kalkis-dron-poster.webp`,
    className: 'bant__video',
    ad: 'Dron videosunu',
  });
  temizlik.ekle(video.destroy);

  const istatistikler: Array<{ hedef: number; etiket: string }> = [
    { hedef: sayilar.madde, etiket: 'kontrol maddesi' },
    { hedef: sayilar.zorunlu, etiket: 'zorunlu madde' },
    { hedef: sayilar.grup, etiket: 'kontrol grubu' },
    { hedef: 0, etiket: 'kurulum' },
  ];
  const degerler = istatistikler.map((i) =>
    h('dd', { class: 'bant__sayi num', text: String(i.hedef) }),
  );
  const sayilarEl = h(
    'dl',
    { class: 'bant__sayilar' },
    ...istatistikler.map((i, n) =>
      // dt önce gelmeli (HTML kuralı); sayının üstte görünmesini CSS sağlar.
      h('div', { class: 'bant__kalem' }, h('dt', { text: i.etiket }), degerler[n] ?? null),
    ),
  );

  let sayildi = false;
  const durdurGozcu = gorunurluk(
    sayilarEl,
    () => {
      if (sayildi) return;
      sayildi = true;
      istatistikler.forEach((i, n) => {
        const el = degerler[n];
        if (el) temizlik.ekle(say(el, i.hedef, String, 1100));
      });
    },
    undefined,
    0.5,
  );
  temizlik.ekle(durdurGozcu);

  return h(
    'section',
    { class: 'bant', attrs: { 'aria-labelledby': 'bant-baslik' } },
    h(
      'div',
      { class: 'bant__medya', attrs: { 'aria-hidden': 'true' } },
      video.video,
      h('div', { class: 'bant__karartma' }),
    ),
    h(
      'div',
      { class: 'container bant__ic' },
      h(
        'h2',
        { class: 'bant__baslik', attrs: { id: 'bant-baslik', 'data-belir': true } },
        'Kâğıt listeler rüzgârda uçar.',
        h('br'),
        h('span', { text: 'Kalkış cebinde kalır.' }),
      ),
      sayilarEl,
      h('span', { class: 'bant__dugme' }, video.dugme),
    ),
  );
}

/* ───────────────────────────── Süreç (DevOps) ───────────────────────────── */

function surec(): HTMLElement {
  const adimlarListesi: Array<{
    ikon: (typeof Icons)[keyof typeof Icons];
    baslik: string;
    metin: string;
  }> = [
    { ikon: Icons.SquareKanban, baslik: 'Kart', metin: 'Kabul kriterleriyle panoda' },
    { ikon: Icons.GitBranch, baslik: 'Dal', metin: 'Her iş karttan açılır' },
    { ikon: Icons.GitPullRequest, baslik: 'PR', metin: 'Kartı bağlar ve kapatır' },
    { ikon: Icons.ShieldCheck, baslik: 'CI', metin: 'Biçim, tip, birim ve kabul testleri' },
    { ikon: Icons.Rocket, baslik: 'Yayın', metin: 'Birleşince kendiliğinden' },
    { ikon: Icons.CircleCheck, baslik: 'Doğrulama', metin: 'Canlıda sürüm kontrolü' },
  ];
  const son = adimlarListesi.length - 1;

  return h(
    'section',
    { class: 'surec', attrs: { 'aria-labelledby': 'surec-baslik' } },
    h(
      'div',
      { class: 'container' },
      h(
        'header',
        { class: 'bolum__ust', attrs: { 'data-belir': true } },
        h('p', { class: 'ust-baslik', text: 'Nasıl geliştirildi?' }),
        h('h2', {
          class: 'bolum__baslik',
          attrs: { id: 'surec-baslik' },
          text: 'Her değişiklik aynı yoldan geçer.',
        }),
        h('p', {
          class: 'bolum__metin',
          text: 'Kalkış bir DevOps süreciyle geliştirildi: her iş panoda bir kartla başlar ve testlerden geçmeden canlıya çıkamaz.',
        }),
      ),
      h(
        'div',
        { class: 'hat', attrs: { 'data-belir': true } },
        h(
          'span',
          { class: 'hat__iz', attrs: { 'aria-hidden': 'true' } },
          h('span', { class: 'hat__yol' }, h('span', { class: 'hat__isik' })),
        ),
        h(
          'ol',
          { class: 'hat__liste' },
          ...adimlarListesi.map((a, i) =>
            h(
              'li',
              { class: 'hat__adim', attrs: { style: `--oran: ${i / son}` } },
              h('span', { class: 'hat__ikon' }, icon(a.ikon, 20)),
              h(
                'span',
                { class: 'hat__metin' },
                h('b', { text: a.baslik }),
                h('span', { text: a.metin }),
              ),
            ),
          ),
        ),
      ),
      h(
        'div',
        { class: 'surec__alt', attrs: { 'data-belir': true } },
        h(
          'p',
          { class: 'surec__surum' },
          h('span', { class: 'surec__canli', attrs: { 'aria-hidden': 'true' } }),
          'Şu an çalışan sürüm: ',
          h('b', { class: 'num', text: `v${__APP_VERSION__} · ${__COMMIT__}` }),
        ),
        h(
          'div',
          { class: 'surec__baglantilar' },
          h(
            'a',
            { class: 'dugme dugme--cam', attrs: { href: BAGLANTILAR.pano } },
            icon(Icons.SquareKanban, 18),
            'İş takip panosu',
          ),
          h(
            'a',
            { class: 'dugme dugme--cam', attrs: { href: BAGLANTILAR.depo } },
            icon(Icons.CodeXml, 18),
            'Kaynak kod',
          ),
          h(
            'a',
            { class: 'dugme dugme--cam', attrs: { href: BAGLANTILAR.surumler } },
            icon(Icons.Tag, 18),
            'Sürüm notları',
          ),
        ),
      ),
    ),
  );
}

/* ───────────────────────────── Kapanış ───────────────────────────── */

function sonCagri(): HTMLElement {
  return h(
    'section',
    { class: 'son-cagri', attrs: { 'aria-labelledby': 'son-cagri-baslik' } },
    h(
      'div',
      { class: 'container son-cagri__ic', attrs: { 'data-belir': true } },
      h('span', { class: 'son-cagri__isaret' }, icon(Icons.PlaneTakeoff, 28)),
      h('h2', {
        class: 'son-cagri__baslik',
        attrs: { id: 'son-cagri-baslik' },
        text: 'Bir sonraki kalkışa hazır mısın?',
      }),
      h('p', { text: 'Kontrol listesini aç, maddeleri işaretle, onayı al ve güvenle kalk.' }),
      h(
        'a',
        { class: 'dugme dugme--buyuk dugme--birincil', attrs: { href: '#/kontrol' } },
        h('span', { text: 'Kontrole başla' }),
        icon(Icons.ArrowRight, 20, 'icon ok-baglanti__ok'),
      ),
    ),
  );
}

/* ───────────────────────────── Sayfa ───────────────────────────── */

/** Kaydırınca beliren öğeler: bir kez, ekranın ~%15'i göründüğünde. */
function belirmeyiBaslat(kok: HTMLElement): () => void {
  const ogeler = kok.querySelectorAll('[data-belir]');
  if (prefersReducedMotion()) {
    for (const o of ogeler) o.classList.add('belirdi');
    return () => undefined;
  }
  const gozcu = new IntersectionObserver(
    (girdiler) => {
      for (const g of girdiler) {
        if (!g.isIntersecting) continue;
        g.target.classList.add('belirdi');
        gozcu.unobserve(g.target);
      }
    },
    { threshold: 0.15, rootMargin: '0px 0px -5% 0px' },
  );
  for (const o of ogeler) gozcu.observe(o);
  return () => gozcu.disconnect();
}

/** Hero görünürken üst çubuk saydam kalır (kabuk bunu data-hero ile okur). */
function ustCubukDurumu(heroEl: HTMLElement): () => void {
  const gozcu = new IntersectionObserver(
    ([girdi]) => {
      heroEl.closest('.uygulama')?.toggleAttribute('data-hero', girdi?.isIntersecting ?? false);
    },
    { rootMargin: '-64px 0px 0px 0px', threshold: 0.12 },
  );
  gozcu.observe(heroEl);
  return () => {
    gozcu.disconnect();
    heroEl.closest('.uygulama')?.removeAttribute('data-hero');
  };
}

export function renderHome(options: HomeOptions): MountedView {
  const opts: Required<HomeOptions> = { now: () => new Date(), ...options };
  const temizlik = temizlikKabi();
  const liste = opts.checklistGroups();
  const sayilar = listeSayilari(liste);
  const toplamMadde = allItems(liste).length;

  const kontrol = kontrolDemosu(liste, opts.now);
  const sablon = sablonDemosu();
  const defter = defterDemosu(opts.now);
  const filo = filoDemosu();
  const bakim = bakimDemosu();
  demoyuBagla(kontrol, temizlik);
  demoyuBagla(sablon, temizlik);
  demoyuBagla(defter, temizlik);
  demoyuBagla(filo, temizlik);
  demoyuBagla(bakim, temizlik);

  const heroEl = hero(opts, temizlik);
  const el = h(
    'div',
    { class: 'ana' },
    heroEl,
    adimlar(sayilar),
    ozellik({
      id: 'ozellik-kontrol',
      ustBaslik: 'Uçuş öncesi kontrol',
      baslik: 'Tek bir atlanan madde, bir uçağa mal olabilir.',
      metin:
        'Zorunlu maddeler eksikken onay kilitli kalır; eksikler vurgulanır ve ilk eksiğe gidilir. Onaydan sonra zorunlu bir işaret kalkarsa onay da kendiliğinden düşer.',
      maddeler: [
        `${toplamMadde} madde, gruplar hâlinde; zorunlular “Zorunlu” etiketli`,
        'İlerleme her dokunuşta anında güncellenir',
        'Sayfa yenilense de işaretler ve onay kaybolmaz',
      ],
      baglanti: { metin: 'Kontrol listesini aç', href: '#/kontrol' },
      gorsel: kontrol.el,
      rozetler: [
        { ikon: Icons.ShieldCheck, metin: `${sayilar.zorunlu} zorunlu madde` },
        { ikon: Icons.Clock, metin: 'Onay saatiyle kaydedilir' },
      ],
    }),
    ozellik({
      id: 'ozellik-sablon',
      ustBaslik: 'Uçak tipine göre liste',
      baslik: 'Her uçağın kendi kontrol listesi.',
      metin:
        'Multikopter, VTOL ve sabit kanat için hazır listelerle başla: pervane yönünden ağırlık merkezine, her tip kendi maddeleriyle gelir. Ekibinin listesini düzenle; değişiklik o tipe kaydedilir.',
      maddeler: [
        'Kontrole başlarken uçak tipini seç, liste kendiliğinden gelir',
        'Madde ekle, sil, zorunlu ya da önerilen yap',
        'Onaydan sonra zorunlu madde eklenirse onay yeniden istenir',
      ],
      baglanti: { metin: 'Listeyi düzenle', href: '#/kontrol/duzenle' },
      gorsel: sablon.el,
      ters: true,
      rozetler: [
        { ikon: Icons.Plane, metin: '3 hazır şablon' },
        { ikon: Icons.Pencil, metin: 'Ekibine göre düzenle' },
      ],
    }),
    ozellik({
      id: 'ozellik-defter',
      ustBaslik: 'Uçuş defteri',
      baslik: 'Her uçuş kayıtlı, toplam süre hazır.',
      metin:
        'Tarih, pilot, uçak ve süreyle kaydet; toplam uçuş sayısı ve süresi kendiliğinden hesaplanır. Yarışma raporu için bütün geçmiş tek yerde.',
      maddeler: [
        'Hatalı alan gösterilir, yazdıkların silinmez',
        'Silinen kayıt "Geri al" ile geri gelir',
        'Onaylı kontrolle yapılan uçuşa rozet',
      ],
      baglanti: { metin: 'Uçuş defterini aç', href: '#/defter' },
      gorsel: defter.el,
      genis: true,
      rozetler: [
        { ikon: Icons.Clock, metin: 'Toplam süre kendiliğinden' },
        { ikon: Icons.ShieldCheck, metin: 'Kontrollü uçuş rozeti' },
      ],
    }),
    ozellik({
      id: 'ozellik-filo',
      ustBaslik: 'Filo',
      baslik: 'Yorgun batarya kalkmaz.',
      metin:
        'Bataryalarını bir kez tanımla; her uçuşta döngü sayısı kendiliğinden artar. Eşiğe yaklaşan sarı, eşiği aşan kırmızıyla işaretlenir ve defter seni daha kalkmadan uyarır.',
      maddeler: [
        'Döngü sayısı uçuş defterinden hesaplanır',
        'Eşiğe yaklaşınca sarı, aşınca kırmızı uyarı',
        'Defterde batarya yazarken kaçıncı döngü olduğu görünür',
      ],
      baglanti: { metin: 'Bataryaları aç', href: '#/filo/bataryalar' },
      gorsel: filo.el,
      genis: true,
      ters: true,
      rozetler: [
        { ikon: Icons.BatteryFull, metin: 'Döngü kendiliğinden sayılır' },
        { ikon: Icons.TriangleAlert, metin: 'Eşik aşılınca kırmızı' },
      ],
    }),
    ozellik({
      id: 'ozellik-bakim',
      ustBaslik: 'Bakım',
      baslik: 'Bakım zamanını defter söyler.',
      metin:
        'Her uçağa bir bakım aralığı ver; uçuş süreleri defterden kendiliğinden toplanır. Aralık yaklaşınca sarı, dolunca kırmızı uyarı çıkar. Bakımı yapınca tek dokunuşla sayaç sıfırlanır.',
      maddeler: [
        'Bakımdan beri uçuş süresi defterden hesaplanır',
        'Aralığın %80’inde sarı, dolunca kırmızı uyarı',
        '“Bakım yapıldı” sayacı sıfırlar; yanlışlıkla basılırsa geri alınır',
      ],
      baglanti: { metin: 'Uçakları aç', href: '#/filo/ucaklar' },
      gorsel: bakim.el,
      genis: true,
      rozetler: [
        { ikon: Icons.Clock, metin: 'Süre kendiliğinden toplanır' },
        { ikon: Icons.Wrench, metin: 'Tek dokunuşla sıfırla' },
      ],
    }),
    bant(sayilar, temizlik),
    surec(),
    sonCagri(),
  );

  // Gözcüler, öğe belgeye eklenince ilk ölçümü kendiliğinden yapar.
  temizlik.ekle(belirmeyiBaslat(el));
  temizlik.ekle(ustCubukDurumu(heroEl));

  return { element: el, destroy: temizlik.temizle };
}
