/**
 * Hash tabanlı yönlendirme. GitHub Pages gibi statik barındırmada sunucu ayarı gerektirmez.
 * Biçim: #/<rota>  — bilinmeyen rota varsayılana düşer.
 */
export function parseRoute<T extends string>(hash: string, routes: readonly T[], fallback: T): T {
  const match = /^#\/([a-z0-9-]+)\/?$/i.exec(hash.trim());
  const candidate = match?.[1]?.toLowerCase();
  return (routes as readonly string[]).includes(candidate ?? '') ? (candidate as T) : fallback;
}

export function routeHref(route: string): string {
  return `#/${route}`;
}
