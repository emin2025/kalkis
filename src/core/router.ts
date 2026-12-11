/**
 * Hash tabanlı yönlendirme. GitHub Pages gibi statik barındırmada sunucu ayarı gerektirmez.
 * Biçim: #/<rota> veya #/<rota>/<alt>  — bilinmeyen rota varsayılana düşer.
 * Alt bölümün geçerli olup olmadığına rotanın kendisi karar verir.
 */
const BICIM = /^#\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?\/?$/i;

export interface RouteMatch<T extends string> {
  route: T;
  /** İkinci bölüm (ör. #/filo/ucaklar → "ucaklar"); yoksa null. */
  alt: string | null;
}

export function matchRoute<T extends string>(
  hash: string,
  routes: readonly T[],
  fallback: T,
): RouteMatch<T> {
  const match = BICIM.exec(hash.trim());
  const candidate = match?.[1]?.toLowerCase() ?? '';
  if (!(routes as readonly string[]).includes(candidate)) return { route: fallback, alt: null };
  return { route: candidate as T, alt: match?.[2]?.toLowerCase() ?? null };
}

export function parseRoute<T extends string>(hash: string, routes: readonly T[], fallback: T): T {
  return matchRoute(hash, routes, fallback).route;
}

export function routeHref(route: string, alt: string | null = null): string {
  return alt ? `#/${route}/${alt}` : `#/${route}`;
}
