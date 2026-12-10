/**
 * Kontrol listesinin saf iş mantığı — DOM'dan bağımsız, birim testleriyle doğrulanır.
 *
 * Güvenlik kuralı: "Uçuşa hazır" onayı yalnızca tüm zorunlu maddeler işaretliyken verilebilir;
 * onaydan sonra zorunlu bir maddenin işareti kaldırılırsa onay da kendiliğinden geri alınır.
 */

export interface ChecklistItem {
  id: string;
  label: string;
  hint?: string;
  required: boolean;
}

export interface ChecklistGroup {
  id: string;
  title: string;
  items: readonly ChecklistItem[];
}

export interface ChecklistState {
  /** İşaretli maddelerin kimlikleri. */
  checked: string[];
  /** "Uçuşa hazır" onayının zamanı (ISO 8601); onay yoksa null. */
  confirmedAt: string | null;
}

export interface Progress {
  done: number;
  total: number;
  requiredDone: number;
  requiredTotal: number;
}

export type ConfirmResult =
  { ok: true; state: ChecklistState } | { ok: false; missing: ChecklistItem[] };

export function emptyState(): ChecklistState {
  return { checked: [], confirmedAt: null };
}

export function allItems(groups: readonly ChecklistGroup[]): ChecklistItem[] {
  return groups.flatMap((g) => g.items);
}

export function isChecked(state: ChecklistState, itemId: string): boolean {
  return state.checked.includes(itemId);
}

export function missingRequired(
  state: ChecklistState,
  groups: readonly ChecklistGroup[],
): ChecklistItem[] {
  return allItems(groups).filter((item) => item.required && !isChecked(state, item.id));
}

export function progress(state: ChecklistState, groups: readonly ChecklistGroup[]): Progress {
  const items = allItems(groups);
  const required = items.filter((i) => i.required);
  return {
    done: items.filter((i) => isChecked(state, i.id)).length,
    total: items.length,
    requiredDone: required.filter((i) => isChecked(state, i.id)).length,
    requiredTotal: required.length,
  };
}

export function groupProgress(
  state: ChecklistState,
  group: ChecklistGroup,
): { done: number; total: number } {
  return {
    done: group.items.filter((i) => isChecked(state, i.id)).length,
    total: group.items.length,
  };
}

/** Maddeyi işaretler veya işaretini kaldırır. Bilinmeyen kimlikleri yok sayar. */
export function setChecked(
  state: ChecklistState,
  groups: readonly ChecklistGroup[],
  itemId: string,
  checked: boolean,
): ChecklistState {
  const item = allItems(groups).find((i) => i.id === itemId);
  if (!item || isChecked(state, itemId) === checked) return state;

  const next: ChecklistState = {
    checked: checked ? [...state.checked, itemId] : state.checked.filter((id) => id !== itemId),
    confirmedAt: state.confirmedAt,
  };
  // Onaydan sonra zorunlu bir madde geri alındıysa onay artık geçerli değildir.
  if (!checked && item.required) next.confirmedAt = null;
  return next;
}

export function canConfirm(state: ChecklistState, groups: readonly ChecklistGroup[]): boolean {
  return missingRequired(state, groups).length === 0;
}

export function confirm(
  state: ChecklistState,
  groups: readonly ChecklistGroup[],
  now: Date,
): ConfirmResult {
  const missing = missingRequired(state, groups);
  if (missing.length > 0) return { ok: false, missing };
  return { ok: true, state: { ...state, confirmedAt: now.toISOString() } };
}

export function isConfirmed(state: ChecklistState, groups: readonly ChecklistGroup[]): boolean {
  return state.confirmedAt !== null && canConfirm(state, groups);
}

/**
 * Depodan okunan ham veriyi doğrular ve güncel listeye uyarlar:
 * artık var olmayan maddeler atılır, tekrarlar temizlenir, geçersiz onay düşürülür.
 */
export function sanitize(raw: unknown, groups: readonly ChecklistGroup[]): ChecklistState | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const { checked, confirmedAt } = raw as Record<string, unknown>;
  if (!Array.isArray(checked)) return null;

  const known = new Set(allItems(groups).map((i) => i.id));
  const ids = [...new Set(checked.filter((id): id is string => typeof id === 'string'))].filter(
    (id) => known.has(id),
  );
  const state: ChecklistState = {
    checked: ids,
    confirmedAt:
      typeof confirmedAt === 'string' && !Number.isNaN(Date.parse(confirmedAt))
        ? confirmedAt
        : null,
  };
  if (state.confirmedAt && !canConfirm(state, groups)) state.confirmedAt = null;
  return state;
}

const saat = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' });
const gunSaat = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

function ayniGun(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** Onay zamanını okunur biçimde verir: bugünse "14:32", değilse "10 Ara 23:41". */
export function formatConfirmedAt(iso: string, now: Date): string {
  const date = new Date(iso);
  return ayniGun(date, now) ? saat.format(date) : gunSaat.format(date);
}
