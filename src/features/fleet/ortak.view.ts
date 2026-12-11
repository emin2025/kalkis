import { h } from '../../core/dom';
import { icon, Icons } from '../../core/icons';
import { dateParts } from '../flightlog/model';
import type { AircraftType, MaintenanceHealth } from './aircraft';
import type { BatteryHealth } from './model';

/** Kart, simge, çubuk ve hapın paylaştığı renk tonu. */
export type Ton = 'iyi' | 'uyari' | 'tehlike';
export type Ikon = (typeof Icons)[keyof typeof Icons];

export const BATARYA_TONU: Record<BatteryHealth, Ton> = {
  saglikli: 'iyi',
  yakin: 'uyari',
  asildi: 'tehlike',
};

export const BAKIM_TONU: Record<MaintenanceHealth, Ton> = {
  uygun: 'iyi',
  yakin: 'uyari',
  zamani: 'tehlike',
};

/** Uçak tipinin simgesi: Filo kartlarında ve kontrol listesinin tip seçicisinde. */
export const TIP_SIMGESI: Record<AircraftType, Ikon> = {
  multikopter: Icons.Drone,
  vtol: Icons.Vtol,
  'sabit-kanat': Icons.Plane,
};

const TON_IKONU: Record<Ton, Ikon> = {
  iyi: Icons.CircleCheck,
  uyari: Icons.CircleAlert,
  tehlike: Icons.TriangleAlert,
};

/** Renk tek başına bilgi taşımaz: hap, simge ve yazıyla birlikte durum söyler. */
export function durumHapi(ton: Ton, metin: string, boyut = 14): HTMLSpanElement {
  return h(
    'span',
    { class: 'durum-hapi', attrs: { 'data-ton': ton } },
    icon(TON_IKONU[ton], boyut),
    metin,
  );
}

/** Alt bölümler arasında en ciddi ton (sekmedeki dikkat noktası için). */
export function enCiddiTon(sayilar: { uyari: number; tehlike: number }): Ton {
  if (sayilar.tehlike > 0) return 'tehlike';
  if (sayilar.uyari > 0) return 'uyari';
  return 'iyi';
}

export interface OzetKutusu {
  kutu: HTMLElement;
  deger: HTMLElement;
}

export function ozetKutusu(testId: string, etiket: string, ikon: Ikon): OzetKutusu {
  const deger = h('span', { class: 'ozet__deger num', attrs: { 'data-testid': testId } });
  const kutu = h(
    'div',
    { class: 'ozet__kutu' },
    h('dt', { class: 'ozet__etiket' }, icon(ikon, 16), etiket),
    h('dd', {}, deger),
  );
  return { kutu, deger };
}

/** "2026-12-05" → "5 Ara" (bu yıl) veya "5 Ara 2025". */
export function kisaTarih(tarih: string, simdi: Date): string {
  const p = dateParts(tarih);
  return `${p.gun} ${p.ay}${p.yil === String(simdi.getFullYear()) ? '' : ` ${p.yil}`}`;
}
