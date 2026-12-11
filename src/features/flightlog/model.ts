/**
 * Uçuş defterinin saf iş mantığı — DOM'dan bağımsız, birim testleriyle doğrulanır.
 * Tarihler yerel takvim günü olarak "YYYY-AA-GG" biçiminde tutulur (saat dilimi kaymasını önler).
 */

import { removeById, restoreAt } from '../../core/collection';

export const GOREV_TURLERI = [
  { id: 'test', ad: 'Test' },
  { id: 'egitim', ad: 'Eğitim' },
  { id: 'gorev', ad: 'Görev' },
  { id: 'yarisma', ad: 'Yarışma' },
] as const;

export type GorevTuru = (typeof GOREV_TURLERI)[number]['id'];

export interface Flight {
  id: string;
  /** Uçuş günü, "YYYY-AA-GG". */
  date: string;
  pilot: string;
  aircraft: string;
  /** Uçuş süresi, tam sayı dakika. */
  durationMin: number;
  mission: GorevTuru;
  battery: string;
  note: string;
  /** Uçuştan önce kullanılan kontrol listesi onayının zamanı; yoksa null. */
  checklistAt: string | null;
  /** Kaydın oluşturulma zamanı (ISO 8601). */
  createdAt: string;
}

/** Formdan gelen ham (metin) değerler. */
export interface FlightDraft {
  date: string;
  pilot: string;
  aircraft: string;
  duration: string;
  mission: string;
  battery: string;
  note: string;
}

export type DraftField = keyof FlightDraft;
export type ValidationErrors = Partial<Record<DraftField, string>>;
export type ValidFlight = Omit<Flight, 'id' | 'createdAt' | 'checklistAt'>;

export type ValidationResult =
  { ok: true; value: ValidFlight } | { ok: false; errors: ValidationErrors };

export const SINIRLAR = {
  metin: 60,
  batarya: 40,
  not: 280,
  sureEnAz: 1,
  sureEnCok: 600,
  enEskiTarih: '2000-01-01',
} as const;

const TARIH_BICIMI = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidDate(value: string): boolean {
  const m = TARIH_BICIMI.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  return date.getFullYear() === y && date.getMonth() === mo - 1 && date.getDate() === d;
}

/** Yerel saate göre bugünün tarihi ("YYYY-AA-GG"). */
export function localDate(now: Date): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Baştaki/sondaki boşlukları atar, içteki çoklu boşlukları teke indirir. */
export function normalizeText(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

/** Karşılaştırma anahtarı: " vtol-1 " ile "VTOL-1" aynı kayıttır (filo ↔ defter eşleşmesi). */
export function textKey(value: string): string {
  return normalizeText(value).toLocaleUpperCase('tr-TR');
}

function isGorevTuru(value: string): value is GorevTuru {
  return GOREV_TURLERI.some((g) => g.id === value);
}

export function validateField(field: DraftField, draft: FlightDraft, today: string): string | null {
  switch (field) {
    case 'date': {
      const v = draft.date.trim();
      if (!v) return 'Uçuş tarihini seçin.';
      if (!isValidDate(v)) return 'Geçerli bir tarih girin.';
      if (v > today) return 'Gelecekteki bir tarih seçilemez.';
      if (v < SINIRLAR.enEskiTarih) return 'Tarih 2000 yılından önce olamaz.';
      return null;
    }
    case 'pilot':
    case 'aircraft': {
      const ad = field === 'pilot' ? 'Pilot adını' : 'Uçak adını';
      const v = normalizeText(draft[field]);
      if (!v) return `${ad} girin.`;
      if (v.length > SINIRLAR.metin) return `En fazla ${SINIRLAR.metin} karakter girebilirsiniz.`;
      return null;
    }
    case 'duration': {
      const v = draft.duration.trim();
      if (!v) return 'Uçuş süresini girin.';
      if (!/^[+-]?\d+$/.test(v)) return 'Süreyi dakika olarak tam sayıyla girin.';
      const n = Number(v);
      if (n < SINIRLAR.sureEnAz) return 'Süre 0’dan büyük olmalı.';
      if (n > SINIRLAR.sureEnCok) return `Süre en fazla ${SINIRLAR.sureEnCok} dakika olabilir.`;
      return null;
    }
    case 'mission':
      return isGorevTuru(draft.mission) ? null : 'Görev türünü seçin.';
    case 'battery':
      return normalizeText(draft.battery).length > SINIRLAR.batarya
        ? `En fazla ${SINIRLAR.batarya} karakter girebilirsiniz.`
        : null;
    case 'note':
      return draft.note.trim().length > SINIRLAR.not
        ? `Not en fazla ${SINIRLAR.not} karakter olabilir.`
        : null;
  }
}

export const ALAN_SIRASI: readonly DraftField[] = [
  'date',
  'duration',
  'pilot',
  'aircraft',
  'mission',
  'battery',
  'note',
];

export function validateDraft(draft: FlightDraft, today: string): ValidationResult {
  const errors: ValidationErrors = {};
  for (const field of ALAN_SIRASI) {
    const error = validateField(field, draft, today);
    if (error) errors[field] = error;
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      date: draft.date.trim(),
      pilot: normalizeText(draft.pilot),
      aircraft: normalizeText(draft.aircraft),
      durationMin: Number(draft.duration.trim()),
      mission: draft.mission as GorevTuru,
      battery: normalizeText(draft.battery),
      note: draft.note.trim(),
    },
  };
}

/** Uçuş tarihine göre en yeni üstte; aynı gün içinde son eklenen üstte. */
export function sortFlights(flights: readonly Flight[]): Flight[] {
  return [...flights].sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
  );
}

export function totals(flights: readonly Flight[]): { count: number; minutes: number } {
  return {
    count: flights.length,
    minutes: flights.reduce((sum, f) => sum + f.durationMin, 0),
  };
}

/** 45 → "45 dk", 60 → "1 sa", 85 → "1 sa 25 dk". */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} dk`;
  return m === 0 ? `${h} sa` : `${h} sa ${m} dk`;
}

export function removeFlight(
  flights: readonly Flight[],
  id: string,
): { flights: Flight[]; removed: { flight: Flight; index: number } | null } {
  const { items, removed } = removeById(flights, id);
  return { flights: items, removed: removed && { flight: removed.item, index: removed.index } };
}

/** Silinen kaydı eski konumuna geri koyar (zaten varsa dokunmaz). */
export function restoreFlight(flights: readonly Flight[], flight: Flight, index: number): Flight[] {
  return restoreAt(flights, flight, index);
}

/** Önceki kayıtlardan öneriler (en son kullanılan önce, tekrarsız). */
export function suggestions(
  flights: readonly Flight[],
  field: 'pilot' | 'aircraft',
  limit = 8,
): string[] {
  const seen = new Map<string, string>();
  for (const f of sortFlights(flights)) {
    const key = f[field].toLocaleLowerCase('tr-TR');
    if (!seen.has(key)) seen.set(key, f[field]);
    if (seen.size >= limit) break;
  }
  return [...seen.values()];
}

/** Kontrol listesi onayı daha önce bir uçuşa rozet olarak verildi mi? */
export function isChecklistUsed(flights: readonly Flight[], confirmedAt: string): boolean {
  return flights.some((f) => f.checklistAt === confirmedAt);
}

function isFlight(raw: unknown): raw is Flight {
  if (typeof raw !== 'object' || raw === null) return false;
  const f = raw as Record<string, unknown>;
  return (
    typeof f.id === 'string' &&
    f.id.length > 0 &&
    typeof f.date === 'string' &&
    isValidDate(f.date) &&
    typeof f.pilot === 'string' &&
    f.pilot.length > 0 &&
    typeof f.aircraft === 'string' &&
    f.aircraft.length > 0 &&
    typeof f.durationMin === 'number' &&
    Number.isInteger(f.durationMin) &&
    f.durationMin >= SINIRLAR.sureEnAz &&
    f.durationMin <= SINIRLAR.sureEnCok &&
    typeof f.mission === 'string' &&
    isGorevTuru(f.mission) &&
    typeof f.battery === 'string' &&
    typeof f.note === 'string' &&
    (f.checklistAt === null || typeof f.checklistAt === 'string') &&
    typeof f.createdAt === 'string'
  );
}

/** Depodan okunan veriyi doğrular; bozuk kayıtları atar, kimliği tekrar edenlerin ilkini tutar. */
export function sanitizeFlights(raw: unknown): Flight[] | null {
  if (!Array.isArray(raw)) return null;
  const ids = new Set<string>();
  const flights: Flight[] = [];
  for (const item of raw) {
    if (!isFlight(item) || ids.has(item.id)) continue;
    ids.add(item.id);
    flights.push(item);
  }
  return flights;
}

const AYLAR = new Intl.DateTimeFormat('tr-TR', { month: 'short' });
const UZUN_TARIH = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

function parcala(date: string): Date {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d);
}

/** "2026-12-11" → { gun: "11", ay: "Ara", yil: "2026" } */
export function dateParts(date: string): { gun: string; ay: string; yil: string } {
  const d = parcala(date);
  return { gun: String(d.getDate()), ay: AYLAR.format(d), yil: String(d.getFullYear()) };
}

/** "2026-12-11" → "11 Aralık 2026" */
export function formatLongDate(date: string): string {
  return UZUN_TARIH.format(parcala(date));
}
