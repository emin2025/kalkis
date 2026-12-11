/**
 * Filo — uçakların ve bakım sayacının saf iş mantığı. DOM'dan bağımsızdır, birim testleriyle doğrulanır.
 *
 * Bakım sayacı saklanmaz; uçuş defterinden türetilir:
 *   bakımdan beri süre = son bakımdan sonra o uçakla kaydedilen uçuşların toplam süresi
 * "Bakım yapıldı" yalnızca bakımın zamanını yazar. Hiç bakım işaretlenmemişse defterdeki tüm uçuşlar sayılır.
 * Uçuş ile uçak, ad üzerinden eşleşir (büyük/küçük harf ve fazla boşluk önemsizdir).
 */

import { formatDuration, localDate, normalizeText, textKey, type Flight } from '../flightlog/model';

export const UCAK_TIPLERI = [
  { id: 'multikopter', ad: 'Multikopter' },
  { id: 'vtol', ad: 'VTOL' },
  { id: 'sabit-kanat', ad: 'Sabit kanat' },
] as const;

export type AircraftType = (typeof UCAK_TIPLERI)[number]['id'];

export interface Aircraft {
  id: string;
  /** Defterdeki "Uçak" alanıyla eşleşen ad, ör. "VTOL-1". Filo içinde tekildir. */
  name: string;
  type: AircraftType;
  /** Bu kadar uçuş saatinden sonra bakım gerekir. */
  intervalHours: number;
  /** Son bakımın zamanı (ISO 8601); hiç işaretlenmediyse null. */
  lastMaintenance: string | null;
  createdAt: string;
}

/** Formdan gelen ham (metin) değerler. */
export interface AircraftDraft {
  name: string;
  type: string;
  interval: string;
}

export type AircraftField = keyof AircraftDraft;
export type AircraftErrors = Partial<Record<AircraftField, string>>;
export type ValidAircraft = Omit<Aircraft, 'id' | 'createdAt' | 'lastMaintenance'>;
export type AircraftValidation =
  { ok: true; value: ValidAircraft } | { ok: false; errors: AircraftErrors };

export const UCAK = {
  ad: 24,
  aralikEnAz: 1,
  aralikEnCok: 500,
  varsayilanAralik: 10,
  varsayilanTip: 'multikopter',
  /** Bakımdan beri süre, aralığın bu oranına ulaşınca "bakım yaklaşıyor" uyarısı başlar. */
  yakinOrani: 0.8,
} as const satisfies Record<string, number | string>;

export const UCAK_ALANLARI: readonly AircraftField[] = ['name', 'type', 'interval'];

export function aircraftKey(name: string): string {
  return textKey(name);
}

export function isAircraftType(value: string): value is AircraftType {
  return UCAK_TIPLERI.some((t) => t.id === value);
}

const TIP_ADI = Object.fromEntries(UCAK_TIPLERI.map((t) => [t.id, t.ad])) as Record<
  AircraftType,
  string
>;

export function typeName(type: AircraftType): string {
  return TIP_ADI[type];
}

function tamSayi(value: string): number | null {
  const v = value.trim();
  return /^[+-]?\d+$/.test(v) ? Number(v) : null;
}

export function validateAircraftField(
  field: AircraftField,
  draft: AircraftDraft,
  existing: readonly Aircraft[],
): string | null {
  switch (field) {
    case 'name': {
      const v = normalizeText(draft.name);
      if (!v) return 'Uçak adını girin.';
      if (v.length > UCAK.ad) return `En fazla ${UCAK.ad} karakter girebilirsiniz.`;
      const key = aircraftKey(v);
      if (existing.some((a) => aircraftKey(a.name) === key)) return 'Bu adla bir uçak zaten var.';
      return null;
    }
    case 'type':
      return isAircraftType(draft.type) ? null : 'Uçak tipini seçin.';
    case 'interval': {
      if (!draft.interval.trim()) return 'Bakım aralığını girin.';
      const n = tamSayi(draft.interval);
      if (n === null) return 'Bakım aralığını saat olarak tam sayıyla girin.';
      if (n < UCAK.aralikEnAz || n > UCAK.aralikEnCok)
        return `Bakım aralığı ${UCAK.aralikEnAz}–${UCAK.aralikEnCok} saat arasında olmalı.`;
      return null;
    }
  }
}

export function validateAircraftDraft(
  draft: AircraftDraft,
  existing: readonly Aircraft[],
): AircraftValidation {
  const errors: AircraftErrors = {};
  for (const field of UCAK_ALANLARI) {
    const error = validateAircraftField(field, draft, existing);
    if (error) errors[field] = error;
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      name: normalizeText(draft.name),
      type: draft.type as AircraftType,
      intervalHours: Number(draft.interval.trim()),
    },
  };
}

/**
 * Uçuş, son bakımdan sonra mı yapıldı?
 * Uçuşlar gün olarak tutulduğu için bakım günündeki uçuşta kayıt zamanına bakılır:
 * bakımdan önce deftere girilmiş uçuş sayılmaz, sonra girilen sayılır.
 */
export function isAfterMaintenance(
  flight: Pick<Flight, 'date' | 'createdAt'>,
  lastMaintenance: string | null,
): boolean {
  if (lastMaintenance === null) return true;
  const bakim = new Date(lastMaintenance);
  const gun = localDate(bakim);
  if (flight.date !== gun) return flight.date > gun;
  return Date.parse(flight.createdAt) > bakim.getTime();
}

export type MaintenanceHealth = 'uygun' | 'yakin' | 'zamani';

export const BAKIM_ADI: Record<MaintenanceHealth, string> = {
  uygun: 'Uygun',
  yakin: 'Bakım yaklaşıyor',
  zamani: 'Bakım zamanı',
};

/** Aralık dolduysa bakım zamanı; aralığın %80'ine ulaştıysa yaklaşıyor; değilse uygun. */
export function maintenanceHealth(minutesSince: number, intervalHours: number): MaintenanceHealth {
  const aralik = intervalHours * 60;
  if (minutesSince >= aralik) return 'zamani';
  if (minutesSince >= Math.ceil(aralik * UCAK.yakinOrani)) return 'yakin';
  return 'uygun';
}

export interface AircraftStatus {
  aircraft: Aircraft;
  /** Son bakımdan (hiç bakım yoksa defterin başından) bu yana uçuş sayısı ve süresi. */
  flightsSince: number;
  minutesSince: number;
  /** Defterdeki tüm uçuşlar. */
  totalFlights: number;
  totalMinutes: number;
  /** Son uçuşun tarihi ("YYYY-AA-GG"); hiç uçmadıysa null. */
  lastFlight: string | null;
  health: MaintenanceHealth;
  /** Aralığa göre kullanım oranı, 0–1 aralığına kırpılmış. */
  usage: number;
  /** Bakıma kalan dakika; aralık aşıldıysa negatif. */
  remainingMin: number;
}

/** Ada göre doğal sıralama: VTOL-2, VTOL-10'dan önce gelir. */
export function sortAircraft(list: readonly Aircraft[]): Aircraft[] {
  return [...list].sort((a, b) =>
    a.name.localeCompare(b.name, 'tr-TR', { numeric: true, sensitivity: 'base' }),
  );
}

export function aircraftStatus(aircraft: Aircraft, flights: readonly Flight[]): AircraftStatus {
  const key = aircraftKey(aircraft.name);
  let flightsSince = 0;
  let minutesSince = 0;
  let totalFlights = 0;
  let totalMinutes = 0;
  let lastFlight: string | null = null;
  for (const f of flights) {
    if (aircraftKey(f.aircraft) !== key) continue;
    totalFlights += 1;
    totalMinutes += f.durationMin;
    if (lastFlight === null || f.date > lastFlight) lastFlight = f.date;
    if (isAfterMaintenance(f, aircraft.lastMaintenance)) {
      flightsSince += 1;
      minutesSince += f.durationMin;
    }
  }
  const aralik = aircraft.intervalHours * 60;
  return {
    aircraft,
    flightsSince,
    minutesSince,
    totalFlights,
    totalMinutes,
    lastFlight,
    health: maintenanceHealth(minutesSince, aircraft.intervalHours),
    usage: Math.min(minutesSince / aralik, 1),
    remainingMin: aralik - minutesSince,
  };
}

/** Her uçağın bakım durumunu uçuş defterinden hesaplar (ad sırasıyla). */
export function aircraftStatuses(
  list: readonly Aircraft[],
  flights: readonly Flight[],
): AircraftStatus[] {
  return sortAircraft(list).map((a) => aircraftStatus(a, flights));
}

export function maintenanceSummary(statuses: readonly AircraftStatus[]): {
  toplam: number;
  yakin: number;
  zamani: number;
} {
  return {
    toplam: statuses.length,
    yakin: statuses.filter((s) => s.health === 'yakin').length,
    zamani: statuses.filter((s) => s.health === 'zamani').length,
  };
}

/** "Bakıma 1 sa 40 dk kaldı" · "Bakım aralığı doldu" · "Aralık 35 dk aşıldı" */
export function formatRemaining(remainingMin: number): string {
  if (remainingMin > 0) return `Bakıma ${formatDuration(remainingMin)} kaldı`;
  if (remainingMin === 0) return 'Bakım aralığı doldu';
  return `Aralık ${formatDuration(-remainingMin)} aşıldı`;
}

/** Bir uçağın son bakım zamanını değiştirir; "Bakım yapıldı" ve onun "Geri al"ı için. */
export function setMaintenance(
  list: readonly Aircraft[],
  id: string,
  lastMaintenance: string | null,
): Aircraft[] {
  return list.map((a) => (a.id === id ? { ...a, lastMaintenance } : a));
}

/** Defter formundaki uçak metnine karşılık gelen kayıtlı uçak. */
export function findAircraft(list: readonly Aircraft[], text: string): Aircraft | undefined {
  const key = aircraftKey(text);
  if (!key) return undefined;
  return list.find((a) => aircraftKey(a.name) === key);
}

export type AircraftHint =
  { tur: 'yok' } | { tur: 'kayitsiz'; ad: string } | { tur: 'kayitli'; status: AircraftStatus };

/** Defterde uçak yazılırken gösterilecek not: kayıtlı uçağın bakım durumu. */
export function aircraftHint(
  list: readonly Aircraft[],
  flights: readonly Flight[],
  text: string,
): AircraftHint {
  const ad = normalizeText(text);
  if (!ad || list.length === 0) return { tur: 'yok' };
  const aircraft = findAircraft(list, ad);
  if (!aircraft) return { tur: 'kayitsiz', ad };
  return { tur: 'kayitli', status: aircraftStatus(aircraft, flights) };
}

function isAircraft(raw: unknown): raw is Aircraft {
  if (typeof raw !== 'object' || raw === null) return false;
  const a = raw as Record<string, unknown>;
  return (
    typeof a.id === 'string' &&
    a.id.length > 0 &&
    typeof a.name === 'string' &&
    normalizeText(a.name).length > 0 &&
    a.name.length <= UCAK.ad &&
    typeof a.type === 'string' &&
    isAircraftType(a.type) &&
    typeof a.intervalHours === 'number' &&
    Number.isInteger(a.intervalHours) &&
    a.intervalHours >= UCAK.aralikEnAz &&
    a.intervalHours <= UCAK.aralikEnCok &&
    (a.lastMaintenance === null ||
      (typeof a.lastMaintenance === 'string' && !Number.isNaN(Date.parse(a.lastMaintenance)))) &&
    typeof a.createdAt === 'string'
  );
}

/** Depodan okunan veriyi doğrular; bozuk kayıtları, tekrar eden kimlik ve adları atar. */
export function sanitizeAircraft(raw: unknown): Aircraft[] | null {
  if (!Array.isArray(raw)) return null;
  const ids = new Set<string>();
  const keys = new Set<string>();
  const out: Aircraft[] = [];
  for (const item of raw) {
    if (!isAircraft(item)) continue;
    const key = aircraftKey(item.name);
    if (ids.has(item.id) || keys.has(key)) continue;
    ids.add(item.id);
    keys.add(key);
    out.push(item);
  }
  return out;
}
