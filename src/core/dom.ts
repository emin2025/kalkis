/**
 * Küçük, güvenli DOM oluşturucu.
 * Kullanıcı verisi her zaman metin düğümü olarak eklenir (innerHTML yok) — XSS'e kapalıdır.
 */

export type Child = Node | string | number | null | undefined | false;
export type AttrValue = string | number | boolean | null | undefined;

type Handlers = {
  [K in keyof HTMLElementEventMap]?: (event: HTMLElementEventMap[K]) => void;
};

export interface Props {
  class?: string;
  attrs?: Record<string, AttrValue>;
  on?: Handlers;
  text?: string;
}

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (props.class) el.className = props.class;
  if (props.attrs) {
    for (const [name, value] of Object.entries(props.attrs)) setAttr(el, name, value);
  }
  if (props.on) {
    for (const [type, handler] of Object.entries(props.on)) {
      el.addEventListener(type, handler as EventListener);
    }
  }
  if (props.text !== undefined) el.textContent = props.text;
  append(el, children);
  return el;
}

/**
 * false/null/undefined özniteliği kaldırır. true, HTML boolean öznitelikleri için boş değer
 * olarak yazılır; ARIA özniteliklerinde ise "true" olarak (ARIA'da boş değer "false" sayılır).
 */
export function setAttr(el: Element, name: string, value: AttrValue): void {
  if (value === false || value == null) el.removeAttribute(name);
  else if (value === true) el.setAttribute(name, name.startsWith('aria-') ? 'true' : '');
  else el.setAttribute(name, String(value));
}

export function append(parent: Node, children: Child[]): void {
  for (const child of children) {
    if (child == null || child === false) continue;
    parent.appendChild(
      typeof child === 'string' || typeof child === 'number'
        ? document.createTextNode(String(child))
        : child,
    );
  }
}

/** Kullanıcı hareketi azaltmayı tercih ediyorsa animasyonları atlamak için. */
export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
