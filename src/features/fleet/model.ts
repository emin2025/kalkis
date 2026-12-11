/**
 * Filo — bataryaların saf iş mantığı. DOM'dan bağımsızdır, birim testleriyle doğrulanır.
 *
 * Döngü sayısı saklanmaz; uçuş defterinden türetilir:
 *   döngü = kayıttan önceki kullanım + o bataryayla kaydedilmiş uçuş sayısı
 * Böylece yanlış girilen bir uçuş silindiğinde ya da "Geri al" yapıldığında sayaç kendiliğinden doğru kalır.
 * Uçuş ile batarya, etiket üzerinden eşleşir (büyük/küçük harf ve fazla boşluk önemsizdir).
 */

import { normalizeText, type Flight } from '../flightlog/model';

export interface Battery {
  id: string;
  /** Bataryanın üzerindeki etiket, ör. "B1". Filo içinde tekildir. */
  label: string;
  /** Seri hücre sayısı (4 → "4S"). */
  cells: number;
  capacityMah: number;
  /** Uygulamaya eklenmeden önce yapılmış döngü sayısı. */
  priorCycles: number;
  /** Bu sayı aşılınca batarya kullanımdan kaldırılmalıdır. */
  cycleLimit: number;
  createdAt: string;
}

/** Formdan gelen ham (metin) değerler. */
export interface BatteryDraft {
  label: string;
  cells: string;
  capacity: string;
  priorCycles: string;
  cycleLimit: string;
}

export type BatteryField = keyof BatteryDraft;
export type BatteryErrors = Partial<Record<BatteryField, string>>;
export type ValidBattery = Omit<Battery, 'id' | 'createdAt'>;
export type BatteryValidation =
  { ok: true; value: ValidBattery } | { ok: false; errors: BatteryErrors };

export const BATARYA = {
  etiket: 16,
  hucreEnAz: 1,
  hucreEnCok: 14,
  varsayilanHucre: 4,
  kapasiteEnAz: 100,
  kapasiteEnCok: 50_000,
  donguEnCok: 5_000,
  esikEnAz: 10,
  esikEnCok: 5_000,
  varsayilanEsik: 150,
  /** Döngü, eşiğin bu oranına ulaşınca "eşiğe yakın" uyarısı başlar. */
  yakinOrani: 0.8,
} as const;

export const BATARYA_ALANLARI: readonly BatteryField[] = [
  'label',
  'cells',
  'capacity',
  'cycleLimit',
  'priorCycles',
];

const SAYI = new Intl.NumberFormat('tr-TR');

/** Etiketleri karşılaştırma anahtarı: " b1 " ile "B1" aynı bataryadır. */
export function batteryKey(label: string): string {
  return normalizeText(label).toLocaleUpperCase('tr-TR');
}

function tamSayi(value: string): number | null {
  const v = value.trim();
  return /^[+-]?\d+$/.test(v) ? Number(v) : null;
}

function aralik(n: number, enAz: number, enCok: number): boolean {
  return n >= enAz && n <= enCok;
}

export function validateBatteryField(
  field: BatteryField,
  draft: BatteryDraft,
  existing: readonly Battery[],
): string | null {
  switch (field) {
    case 'label': {
      const v = normalizeText(draft.label);
      if (!v) return 'Batarya etiketini girin.';
      if (v.length > BATARYA.etiket) return `En fazla ${BATARYA.etiket} karakter girebilirsiniz.`;
      const key = batteryKey(v);
      if (existing.some((b) => batteryKey(b.label) === key))
        return 'Bu etiketle bir batarya zaten var.';
      return null;
    }
    case 'cells': {
      const n = tamSayi(draft.cells);
      if (n === null || !aralik(n, BATARYA.hucreEnAz, BATARYA.hucreEnCok))
        return `Hücre sayısını seçin (${BATARYA.hucreEnAz}S–${BATARYA.hucreEnCok}S).`;
      return null;
    }
    case 'capacity': {
      if (!draft.capacity.trim()) return 'Kapasiteyi girin.';
      const n = tamSayi(draft.capacity);
      if (n === null) return 'Kapasiteyi mAh olarak tam sayıyla girin.';
      if (!aralik(n, BATARYA.kapasiteEnAz, BATARYA.kapasiteEnCok))
        return `Kapasite ${SAYI.format(BATARYA.kapasiteEnAz)}–${SAYI.format(BATARYA.kapasiteEnCok)} mAh arasında olmalı.`;
      return null;
    }
    case 'priorCycles': {
      if (!draft.priorCycles.trim()) return null; // boş = 0
      const n = tamSayi(draft.priorCycles);
      if (n === null) return 'Döngü sayısını tam sayıyla girin.';
      if (!aralik(n, 0, BATARYA.donguEnCok))
        return `Önceki döngü 0–${SAYI.format(BATARYA.donguEnCok)} arasında olmalı.`;
      return null;
    }
    case 'cycleLimit': {
      if (!draft.cycleLimit.trim()) return 'Döngü eşiğini girin.';
      const n = tamSayi(draft.cycleLimit);
      if (n === null) return 'Eşiği tam sayıyla girin.';
      if (!aralik(n, BATARYA.esikEnAz, BATARYA.esikEnCok))
        return `Eşik ${BATARYA.esikEnAz}–${SAYI.format(BATARYA.esikEnCok)} arasında olmalı.`;
      return null;
    }
  }
}

export function validateBatteryDraft(
  draft: BatteryDraft,
  existing: readonly Battery[],
): BatteryValidation {
  const errors: BatteryErrors = {};
  for (const field of BATARYA_ALANLARI) {
    const error = validateBatteryField(field, draft, existing);
    if (error) errors[field] = error;
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      label: normalizeText(draft.label),
      cells: Number(draft.cells.trim()),
      capacityMah: Number(draft.capacity.trim()),
      priorCycles: draft.priorCycles.trim() ? Number(draft.priorCycles.trim()) : 0,
      cycleLimit: Number(draft.cycleLimit.trim()),
    },
  };
}

export type BatteryHealth = 'saglikli' | 'yakin' | 'asildi';

export const SAGLIK_ADI: Record<BatteryHealth, string> = {
  saglikli: 'Sağlıklı',
  yakin: 'Eşiğe yakın',
  asildi: 'Eşik aşıldı',
};

/** Eşik aşıldıysa (döngü > eşik) kırmızı; eşiğin %80'ine ulaştıysa sarı; değilse sağlıklı. */
export function batteryHealth(cycles: number, limit: number): BatteryHealth {
  if (cycles > limit) return 'asildi';
  if (cycles >= Math.ceil(limit * BATARYA.yakinOrani)) return 'yakin';
  return 'saglikli';
}

export interface BatteryStatus {
  battery: Battery;
  /** Defterde bu bataryayla kaydedilmiş uçuş sayısı. */
  flights: number;
  cycles: number;
  /** Son kullanıldığı uçuşun tarihi ("YYYY-AA-GG"); hiç kullanılmadıysa null. */
  lastUsed: string | null;
  health: BatteryHealth;
  /** Eşiğe göre kullanım oranı, 0–1 aralığına kırpılmış. */
  usage: number;
}

/** "4S · 5.000 mAh" */
export function formatBatterySpec(b: Pick<Battery, 'cells' | 'capacityMah'>): string {
  return `${b.cells}S · ${SAYI.format(b.capacityMah)} mAh`;
}

/** Etikete göre doğal sıralama: B2, B10'dan önce gelir. */
export function sortBatteries(batteries: readonly Battery[]): Battery[] {
  return [...batteries].sort((a, b) =>
    a.label.localeCompare(b.label, 'tr-TR', { numeric: true, sensitivity: 'base' }),
  );
}

export function batteryStatus(
  battery: Battery,
  usage: { flights: number; lastUsed: string | null },
): BatteryStatus {
  const cycles = battery.priorCycles + usage.flights;
  return {
    battery,
    flights: usage.flights,
    cycles,
    lastUsed: usage.lastUsed,
    health: batteryHealth(cycles, battery.cycleLimit),
    usage: Math.min(cycles / battery.cycleLimit, 1),
  };
}

/** Her bataryanın döngüsünü ve sağlığını uçuş defterinden hesaplar (etiket sırasıyla). */
export function batteryStatuses(
  batteries: readonly Battery[],
  flights: readonly Flight[],
): BatteryStatus[] {
  const kullanim = new Map<string, { flights: number; lastUsed: string | null }>();
  for (const f of flights) {
    if (!f.battery) continue;
    const key = batteryKey(f.battery);
    const k = kullanim.get(key) ?? { flights: 0, lastUsed: null };
    k.flights += 1;
    if (k.lastUsed === null || f.date > k.lastUsed) k.lastUsed = f.date;
    kullanim.set(key, k);
  }
  return sortBatteries(batteries).map((b) =>
    batteryStatus(b, kullanim.get(batteryKey(b.label)) ?? { flights: 0, lastUsed: null }),
  );
}

export function fleetSummary(statuses: readonly BatteryStatus[]): {
  toplam: number;
  yakin: number;
  asildi: number;
} {
  return {
    toplam: statuses.length,
    yakin: statuses.filter((s) => s.health === 'yakin').length,
    asildi: statuses.filter((s) => s.health === 'asildi').length,
  };
}

/** Defter formundaki batarya metnine karşılık gelen kayıtlı batarya. */
export function findBattery(batteries: readonly Battery[], text: string): Battery | undefined {
  const key = batteryKey(text);
  if (!key) return undefined;
  return batteries.find((b) => batteryKey(b.label) === key);
}

export type BatteryHint =
  | { tur: 'yok' }
  | { tur: 'kayitsiz'; etiket: string }
  | { tur: 'kayitli'; status: BatteryStatus; sonraki: number; saglik: BatteryHealth };

/**
 * Defterde batarya yazılırken gösterilecek not:
 * kayıtlı bataryada bu uçuşla kaçıncı döngüye girileceği ve eşik durumu.
 */
export function batteryHint(
  batteries: readonly Battery[],
  flights: readonly Flight[],
  text: string,
): BatteryHint {
  const etiket = normalizeText(text);
  if (!etiket || batteries.length === 0) return { tur: 'yok' };
  const battery = findBattery(batteries, etiket);
  if (!battery) return { tur: 'kayitsiz', etiket };
  const status = batteryStatuses([battery], flights)[0] as BatteryStatus;
  const sonraki = status.cycles + 1;
  return { tur: 'kayitli', status, sonraki, saglik: batteryHealth(sonraki, battery.cycleLimit) };
}

function isBattery(raw: unknown): raw is Battery {
  if (typeof raw !== 'object' || raw === null) return false;
  const b = raw as Record<string, unknown>;
  const tam = (v: unknown, enAz: number, enCok: number): boolean =>
    typeof v === 'number' && Number.isInteger(v) && aralik(v, enAz, enCok);
  return (
    typeof b.id === 'string' &&
    b.id.length > 0 &&
    typeof b.label === 'string' &&
    normalizeText(b.label).length > 0 &&
    b.label.length <= BATARYA.etiket &&
    tam(b.cells, BATARYA.hucreEnAz, BATARYA.hucreEnCok) &&
    tam(b.capacityMah, BATARYA.kapasiteEnAz, BATARYA.kapasiteEnCok) &&
    tam(b.priorCycles, 0, BATARYA.donguEnCok) &&
    tam(b.cycleLimit, BATARYA.esikEnAz, BATARYA.esikEnCok) &&
    typeof b.createdAt === 'string'
  );
}

/** Depodan okunan veriyi doğrular; bozuk kayıtları, tekrar eden kimlik ve etiketleri atar. */
export function sanitizeBatteries(raw: unknown): Battery[] | null {
  if (!Array.isArray(raw)) return null;
  const ids = new Set<string>();
  const keys = new Set<string>();
  const out: Battery[] = [];
  for (const item of raw) {
    if (!isBattery(item)) continue;
    const key = batteryKey(item.label);
    if (ids.has(item.id) || keys.has(key)) continue;
    ids.add(item.id);
    keys.add(key);
    out.push(item);
  }
  return out;
}
