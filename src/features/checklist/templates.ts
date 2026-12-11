/**
 * Uçak tipine göre kontrol listesi şablonları (kart #8) — saf iş mantığı, birim testleriyle doğrulanır.
 *
 * Yalnızca kullanıcının değiştirdiği şablonlar saklanır; değiştirilmemiş tip hazır listeyi kullanır.
 * Bir şablon düzenlemeyle yeniden hazır listeye eşit olursa kaydı da silinir ("Varsayılana döndür"
 * ile aynı sonuç). Böylece hazır listeler sonraki sürümlerde güncellendiğinde dokunulmamış tipler
 * de güncel listeyi alır.
 */

import { UCAK_TIPLERI, type AircraftType } from '../fleet/aircraft';
import { normalizeText, textKey } from '../flightlog/model';
import { VARSAYILAN_SABLONLAR } from './data';
import { allItems, type ChecklistGroup, type ChecklistItem } from './model';

/** Kullanıcının değiştirdiği şablonlar; olmayan tip hazır listeyi kullanır. */
export type Templates = Readonly<Partial<Record<AircraftType, readonly ChecklistGroup[]>>>;

export const SABLON = {
  /** Madde adının en fazla uzunluğu. */
  ad: 60,
} as const;

/** Silinen madde ve yeri: "Geri al" maddeyi aynı gruba, aynı sıraya koyar. */
export interface RemovedItem {
  type: AircraftType;
  groupId: string;
  index: number;
  item: ChecklistItem;
}

export function templateFor(templates: Templates, type: AircraftType): readonly ChecklistGroup[] {
  return templates[type] ?? VARSAYILAN_SABLONLAR[type];
}

function esit(a: readonly ChecklistGroup[], b: readonly ChecklistGroup[]): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function isDefaultTemplate(templates: Templates, type: AircraftType): boolean {
  const kayitli = templates[type];
  return kayitli === undefined || esit(kayitli, VARSAYILAN_SABLONLAR[type]);
}

export function resetTemplate(templates: Templates, type: AircraftType): Templates {
  if (templates[type] === undefined) return templates;
  const next = { ...templates };
  delete next[type];
  return next;
}

/** Tipin gruplarını değiştirir; sonuç hazır listeye eşitse kaydı siler. */
function degistir(
  templates: Templates,
  type: AircraftType,
  fn: (groups: readonly ChecklistGroup[]) => readonly ChecklistGroup[],
): Templates {
  const once = templateFor(templates, type);
  const sonra = fn(once);
  if (sonra === once) return templates;
  if (esit(sonra, VARSAYILAN_SABLONLAR[type])) return resetTemplate(templates, type);
  return { ...templates, [type]: sonra };
}

function grubuDegistir(
  groups: readonly ChecklistGroup[],
  groupId: string,
  fn: (items: readonly ChecklistItem[]) => readonly ChecklistItem[],
): readonly ChecklistGroup[] {
  const grup = groups.find((g) => g.id === groupId);
  if (!grup) return groups;
  const items = fn(grup.items);
  if (items === grup.items) return groups;
  return groups.map((g) => (g === grup ? { ...g, items } : g));
}

/** Yeni madde adını denetler; hata yoksa null döner. */
export function validateItemLabel(value: string, groups: readonly ChecklistGroup[]): string | null {
  const ad = normalizeText(value);
  if (!ad) return 'Madde adını girin.';
  if (ad.length > SABLON.ad) return `En fazla ${SABLON.ad} karakter girebilirsiniz.`;
  const anahtar = textKey(ad);
  if (allItems(groups).some((i) => textKey(i.label) === anahtar)) {
    return 'Bu madde listede zaten var.';
  }
  return null;
}

/** Maddeyi grubun sonuna ekler. Grup yoksa veya kimlik kullanılıyorsa hiçbir şey değişmez. */
export function addItem(
  templates: Templates,
  type: AircraftType,
  groupId: string,
  item: { id: string; label: string; required: boolean },
): Templates {
  return degistir(templates, type, (groups) => {
    if (allItems(groups).some((i) => i.id === item.id)) return groups;
    const yeni: ChecklistItem = {
      id: item.id,
      label: normalizeText(item.label),
      required: item.required,
    };
    return grubuDegistir(groups, groupId, (items) => [...items, yeni]);
  });
}

export function removeItem(
  templates: Templates,
  type: AircraftType,
  itemId: string,
): { templates: Templates; removed: RemovedItem | null } {
  const groups = templateFor(templates, type);
  for (const grup of groups) {
    const index = grup.items.findIndex((i) => i.id === itemId);
    const item = grup.items[index];
    if (!item) continue;
    return {
      templates: degistir(templates, type, (gs) =>
        grubuDegistir(gs, grup.id, (items) => items.filter((i) => i.id !== itemId)),
      ),
      removed: { type, groupId: grup.id, index, item },
    };
  }
  return { templates, removed: null };
}

/** Silinen maddeyi eski yerine koyar ("Geri al"). */
export function restoreItem(templates: Templates, removed: RemovedItem): Templates {
  return degistir(templates, removed.type, (groups) => {
    if (allItems(groups).some((i) => i.id === removed.item.id)) return groups;
    return grubuDegistir(groups, removed.groupId, (items) => [
      ...items.slice(0, removed.index),
      removed.item,
      ...items.slice(removed.index),
    ]);
  });
}

export function setRequired(
  templates: Templates,
  type: AircraftType,
  itemId: string,
  required: boolean,
): Templates {
  return degistir(templates, type, (groups) => {
    const grup = groups.find((g) => g.items.some((i) => i.id === itemId));
    if (!grup) return groups;
    return grubuDegistir(groups, grup.id, (items) =>
      items.some((i) => i.id === itemId && i.required !== required)
        ? items.map((i) => (i.id === itemId ? { ...i, required } : i))
        : items,
    );
  });
}

// ——— Depodan okuma ———

function metin(value: unknown): string | null {
  return typeof value === 'string' && normalizeText(value) ? normalizeText(value) : null;
}

function maddeyiOku(raw: unknown): ChecklistItem | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const id = metin(r.id);
  const label = metin(r.label);
  if (!id || !label || label.length > SABLON.ad || typeof r.required !== 'boolean') return null;
  const hint = metin(r.hint);
  return hint ? { id, label, hint, required: r.required } : { id, label, required: r.required };
}

function gruplariOku(raw: unknown): ChecklistGroup[] | null {
  if (!Array.isArray(raw)) return null;
  const gorulen = new Set<string>();
  const groups: ChecklistGroup[] = [];
  for (const g of raw as unknown[]) {
    if (typeof g !== 'object' || g === null) continue;
    const r = g as Record<string, unknown>;
    const id = metin(r.id);
    const title = metin(r.title);
    if (!id || !title || !Array.isArray(r.items) || groups.some((x) => x.id === id)) continue;
    const items: ChecklistItem[] = [];
    for (const m of r.items as unknown[]) {
      const item = maddeyiOku(m);
      if (!item || gorulen.has(item.id)) continue;
      gorulen.add(item.id);
      items.push(item);
    }
    groups.push({ id, title, items });
  }
  return groups.length > 0 ? groups : null;
}

/**
 * Depodan okunan şablonları doğrular: bozuk madde atılır, tekrarlanan kimlik bir kez alınır,
 * okunamayan tip hazır listesine döner.
 */
export function sanitizeTemplates(raw: unknown): Templates | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  let templates: Templates = {};
  for (const { id } of UCAK_TIPLERI) {
    const groups = gruplariOku(r[id]);
    if (groups) templates = degistir(templates, id, () => groups);
  }
  return templates;
}
