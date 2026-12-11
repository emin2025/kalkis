import { h } from '../../core/dom';
import { createId } from '../../core/id';
import { icon, Icons } from '../../core/icons';
import { routeHref } from '../../core/router';
import type { Store } from '../../core/storage';
import type { MountedView } from '../../app/types';
import type { Flight } from '../flightlog/model';
import { aircraftStatuses, maintenanceSummary, type Aircraft } from './aircraft';
import { bataryaPaneli } from './bataryalar.view';
import { batteryStatuses, fleetSummary, type Battery } from './model';
import { enCiddiTon, type Ikon } from './ortak.view';
import { ucakPaneli } from './ucaklar.view';

export const FILO_BOLUMLERI = ['ucaklar', 'bataryalar'] as const;
export type FiloBolumu = (typeof FILO_BOLUMLERI)[number];

const BOLUM: Record<FiloBolumu, { ad: string; ikon: Ikon }> = {
  ucaklar: { ad: 'Uçaklar', ikon: Icons.Plane },
  bataryalar: { ad: 'Bataryalar', ikon: Icons.BatteryFull },
};

export interface FleetViewOptions {
  aircraft: Store<Aircraft[]>;
  batteries: Store<Battery[]>;
  flights: Store<Flight[]>;
  /** Adresteki alt bölüm (#/filo/<alt>); yoksa son açılan bölüm. */
  alt?: string | null;
  now?: () => Date;
  newId?: () => string;
}

/** Oturum boyunca son açılan bölüm: sekmelerden Filo'ya dönünce aynı yer açılır. */
let sonBolum: FiloBolumu = 'ucaklar';

function bolumMu(alt: string | null | undefined): alt is FiloBolumu {
  return (FILO_BOLUMLERI as readonly string[]).includes(alt ?? '');
}

/** Filo ekranı: Uçaklar (bakım sayacı) ve Bataryalar (döngü sayacı) alt bölümleri. */
export function renderFleet({
  aircraft,
  batteries,
  flights,
  alt = null,
  now = () => new Date(),
  newId = () => createId(),
}: FleetViewOptions): MountedView {
  const paneller: Record<FiloBolumu, MountedView> = {
    ucaklar: ucakPaneli({ aircraft, flights, now, newId }),
    bataryalar: bataryaPaneli({ batteries, flights, now, newId }),
  };

  const sekmeler = {} as Record<
    FiloBolumu,
    { dugme: HTMLButtonElement; sayi: HTMLElement; nokta: HTMLElement; panel: HTMLElement }
  >;

  const sekmeListesi = h('div', {
    class: 'filo-sekmeleri',
    attrs: { role: 'tablist', 'aria-label': 'Filo bölümleri' },
  });

  for (const b of FILO_BOLUMLERI) {
    const sayi = h('span', { class: 'filo-sekmesi__sayi num' });
    const nokta = h('span', { class: 'filo-sekmesi__nokta' });
    const dugme = h(
      'button',
      {
        class: 'filo-sekmesi',
        attrs: {
          type: 'button',
          role: 'tab',
          id: `filo-sekme-${b}`,
          'aria-controls': `filo-panel-${b}`,
        },
        on: { click: () => sec(b) },
      },
      icon(BOLUM[b].ikon, 18),
      h('span', { text: BOLUM[b].ad }),
      sayi,
      nokta,
    );
    const panel = h(
      'div',
      {
        class: 'filo-paneli',
        attrs: { role: 'tabpanel', id: `filo-panel-${b}`, 'aria-labelledby': `filo-sekme-${b}` },
      },
      paneller[b].element,
    );
    sekmeler[b] = { dugme, sayi, nokta, panel };
    sekmeListesi.append(dugme);
  }

  // Ok tuşları sekmeler arasında gezdirir (WAI-ARIA sekme deseni, otomatik etkinleştirme).
  sekmeListesi.addEventListener('keydown', (e) => {
    const sira = FILO_BOLUMLERI.indexOf(sonBolum);
    const n = FILO_BOLUMLERI.length;
    const hedef =
      e.key === 'ArrowRight'
        ? FILO_BOLUMLERI[(sira + 1) % n]
        : e.key === 'ArrowLeft'
          ? FILO_BOLUMLERI[(sira - 1 + n) % n]
          : e.key === 'Home'
            ? FILO_BOLUMLERI[0]
            : e.key === 'End'
              ? FILO_BOLUMLERI[n - 1]
              : undefined;
    if (!hedef) return;
    e.preventDefault();
    sec(hedef);
    sekmeler[hedef].dugme.focus();
  });

  function sec(bolum: FiloBolumu): void {
    sonBolum = bolum;
    for (const b of FILO_BOLUMLERI) {
      const secili = b === bolum;
      sekmeler[b].dugme.setAttribute('aria-selected', String(secili));
      sekmeler[b].dugme.tabIndex = secili ? 0 : -1;
      sekmeler[b].panel.hidden = !secili;
    }
    // Adres bölümü gösterir (paylaşılabilir), geçmişe yeni kayıt eklemeden.
    const adres = routeHref('filo', bolum);
    if (location.hash !== adres) history.replaceState(null, '', adres);
  }

  /** Sekmelerdeki sayı ve dikkat noktası: diğer bölümdeki uyarı da görünür kalır. */
  function sekmeleriGuncelle(): void {
    const ucak = maintenanceSummary(aircraftStatuses(aircraft.get(), flights.get()));
    const pil = fleetSummary(batteryStatuses(batteries.get(), flights.get()));
    const durum: Record<FiloBolumu, { toplam: number; uyari: number; tehlike: number }> = {
      ucaklar: { toplam: ucak.toplam, uyari: ucak.yakin, tehlike: ucak.zamani },
      bataryalar: { toplam: pil.toplam, uyari: pil.yakin, tehlike: pil.asildi },
    };
    for (const b of FILO_BOLUMLERI) {
      const d = durum[b];
      const ton = enCiddiTon(d);
      sekmeler[b].sayi.textContent = d.toplam > 0 ? String(d.toplam) : '';
      sekmeler[b].nokta.dataset.ton = ton;
      sekmeler[b].nokta.replaceChildren(
        ton === 'iyi'
          ? ''
          : h('span', {
              class: 'sr-only',
              text: ton === 'tehlike' ? ' (acil uyarı var)' : ' (uyarı var)',
            }),
      );
    }
  }

  const element = h(
    'section',
    { class: 'filo-ekrani' },
    h(
      'header',
      { class: 'sayfa-basligi' },
      h('h1', { attrs: { tabindex: -1 }, text: 'Filo' }),
      h('p', {
        text: 'Uçaklarınızı ve bataryalarınızı tanımlayın. Bakım sayacı ve döngü sayısı uçuş defterinden kendiliğinden hesaplanır.',
      }),
    ),
    sekmeListesi,
    ...FILO_BOLUMLERI.map((b) => sekmeler[b].panel),
  );

  sec(bolumMu(alt) ? alt : sonBolum);
  sekmeleriGuncelle();
  const birak = [
    aircraft.subscribe(sekmeleriGuncelle),
    batteries.subscribe(sekmeleriGuncelle),
    flights.subscribe(sekmeleriGuncelle),
  ];

  return {
    element,
    altDegisti: (yeni) => {
      if (bolumMu(yeni)) sec(yeni);
      else sec(sonBolum);
    },
    destroy: () => {
      birak.forEach((b) => b());
      for (const b of FILO_BOLUMLERI) paneller[b].destroy?.();
    },
  };
}
