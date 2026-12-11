export const ROUTES = ['ana', 'kontrol', 'defter', 'filo'] as const;
export type Route = (typeof ROUTES)[number];

/** Ekrana yerleştirilmiş bir görünüm. destroy, ayrılırken dinleyicileri temizler. */
export interface MountedView {
  element: HTMLElement;
  destroy?: () => void;
  /** Aynı rotada alt bölüm değişince (ör. #/filo/ucaklar → #/filo/bataryalar) çağrılır. */
  altDegisti?: (alt: string | null) => void;
}

export interface ViewDefinition {
  /** Belge başlığında kullanılır. */
  title: string;
  /** Rotanın kabul ettiği alt bölümler (#/<rota>/<alt>); diğerleri adresten atılır. */
  altlar?: readonly string[];
  render: (alt: string | null) => MountedView;
}

export type ViewRegistry = Record<Route, ViewDefinition>;
