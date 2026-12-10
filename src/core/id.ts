interface UuidKaynagi {
  randomUUID?: () => string;
}

/** Benzersiz kimlik: tarayıcı destekliyorsa crypto.randomUUID, yoksa zaman + rastgele yedek. */
export function createId(source: UuidKaynagi | null = globalThis.crypto): string {
  if (typeof source?.randomUUID === 'function') return source.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
