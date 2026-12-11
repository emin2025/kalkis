/** Kimlikli kayıt listeleri için saf yardımcılar (uçuşlar, bataryalar…). */

export interface Kimlikli {
  id: string;
}

export interface Silinen<T> {
  item: T;
  index: number;
}

/** Kaydı listeden çıkarır; geri alabilmek için kaydı ve eski konumunu da döndürür. */
export function removeById<T extends Kimlikli>(
  items: readonly T[],
  id: string,
): { items: T[]; removed: Silinen<T> | null } {
  const index = items.findIndex((x) => x.id === id);
  if (index === -1) return { items: [...items], removed: null };
  const item = items[index] as T;
  return { items: items.filter((x) => x.id !== id), removed: { item, index } };
}

/** Silinen kaydı eski konumuna geri koyar (zaten varsa dokunmaz; konum sınırlara kırpılır). */
export function restoreAt<T extends Kimlikli>(items: readonly T[], item: T, index: number): T[] {
  if (items.some((x) => x.id === item.id)) return [...items];
  const next = [...items];
  next.splice(Math.min(Math.max(index, 0), next.length), 0, item);
  return next;
}
