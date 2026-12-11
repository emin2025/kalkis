export const ROUTES = ['ana', 'kontrol', 'defter', 'filo'] as const;
export type Route = (typeof ROUTES)[number];

/** Ekrana yerleştirilmiş bir görünüm. destroy, ayrılırken dinleyicileri temizler. */
export interface MountedView {
  element: HTMLElement;
  destroy?: () => void;
}

export interface ViewDefinition {
  /** Belge başlığında kullanılır. */
  title: string;
  render: () => MountedView;
}

export type ViewRegistry = Record<Route, ViewDefinition>;
