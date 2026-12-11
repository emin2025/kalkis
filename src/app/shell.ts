import { h } from '../core/dom';
import { icon, Icons } from '../core/icons';
import { matchRoute, routeHref } from '../core/router';
import { BAGLANTILAR } from './baglantilar';
import { ROUTES, type MountedView, type Route, type ViewRegistry } from './types';

const DEPO = BAGLANTILAR.depo;

const SEKMELER: Record<Route, { etiket: string; ikon: (typeof Icons)[keyof typeof Icons] }> = {
  ana: { etiket: 'Ana sayfa', ikon: Icons.House },
  kontrol: { etiket: 'Kontrol', ikon: Icons.ListChecks },
  defter: { etiket: 'Defter', ikon: Icons.NotebookPen },
  filo: { etiket: 'Filo', ikon: Icons.Drone },
};

/** Ana sayfa kök adreste (#/) durur; diğer bölümler #/<rota>[/<alt>] biçimindedir. */
function adres(route: Route, alt: string | null = null): string {
  return route === 'ana' ? '#/' : routeHref(route, alt);
}

/** Uygulama kabuğunu kurar ve hash değiştikçe ilgili görünümü yerleştirir. */
export function startApp(root: HTMLElement, views: ViewRegistry): void {
  const sekmeBaglantilari = new Map<Route, HTMLAnchorElement>();

  const nav = h(
    'nav',
    {
      class: 'sekmeler',
      attrs: { 'aria-label': 'Bölümler', style: `--sekme-sayisi: ${ROUTES.length}` },
    },
    h('span', { class: 'sekmeler__gosterge', attrs: { 'aria-hidden': 'true' } }),
  );
  for (const route of ROUTES) {
    const { etiket, ikon } = SEKMELER[route];
    const a = h(
      'a',
      { class: 'sekme', attrs: { href: adres(route) } },
      icon(ikon, 18),
      h('span', { text: etiket }),
    );
    sekmeBaglantilari.set(route, a);
    nav.append(a);
  }

  const ustCubuk = h(
    'header',
    { class: 'ust-cubuk' },
    h(
      'div',
      { class: 'ust-cubuk__ic container' },
      h(
        'a',
        { class: 'marka', attrs: { href: adres('ana'), 'aria-label': 'Kalkış ana sayfa' } },
        h('span', { class: 'marka__isaret' }, icon(Icons.PlaneTakeoff, 20)),
        h('span', { class: 'marka__ad', text: 'Kalkış' }),
      ),
      nav,
    ),
  );

  const icerik = h('main', { class: 'icerik container', attrs: { id: 'icerik', tabindex: -1 } });

  const surum = h('span', { class: 'num' }, `Kalkış v${__APP_VERSION__} · `);
  surum.append(
    /^[0-9a-f]{7}$/.test(__COMMIT__)
      ? h('a', { attrs: { href: `${DEPO}/commit/${__COMMIT__}` }, text: __COMMIT__ })
      : h('span', { text: __COMMIT__ }),
    ' · ',
    h('a', { attrs: { href: DEPO }, text: 'Kaynak kod' }),
  );

  const altBilgi = h(
    'footer',
    { class: 'alt-bilgi container' },
    h(
      'div',
      { class: 'alt-bilgi__ic' },
      h(
        'span',
        { class: 'alt-bilgi__gizlilik' },
        icon(Icons.Lock, 14),
        'Verileriniz yalnızca bu cihazda, tarayıcınızda saklanır.',
      ),
      surum,
    ),
  );

  const uygulama = h('div', { class: 'uygulama' });
  root.replaceChildren(uygulama);
  uygulama.append(
    h('a', {
      class: 'atla',
      attrs: { href: '#icerik' },
      text: 'İçeriğe atla',
      on: {
        click: (e) => {
          e.preventDefault();
          icerik.focus();
        },
      },
    }),
    ustCubuk,
    icerik,
    altBilgi,
  );

  let aktif: { route: Route; view: MountedView } | null = null;

  function goster(ilkAcilis: boolean): void {
    const eslesme = matchRoute(location.hash, ROUTES, 'ana');
    const route = eslesme.route;
    const tanim = views[route];
    const alt = eslesme.alt !== null && tanim.altlar?.includes(eslesme.alt) ? eslesme.alt : null;
    // Geçersiz adresleri kalıcı olarak düzelt (geçmişe kayıt eklemeden).
    if (location.hash !== adres(route, alt)) {
      history.replaceState(null, '', adres(route, alt));
    }
    if (aktif?.route === route) {
      aktif.view.altDegisti?.(alt);
      return;
    }

    aktif?.view.destroy?.();
    const view = tanim.render(alt);
    view.element.classList.add('gorunum');
    icerik.replaceChildren(view.element);
    aktif = { route, view };
    // Ana sayfa tam genişlikte, üst çubuğun altından başlayan bir düzen kullanır.
    uygulama.dataset.rota = route;

    document.title = `${tanim.title} · Kalkış`;
    nav.style.setProperty('--sekme', String(ROUTES.indexOf(route)));
    for (const [r, a] of sekmeBaglantilari) {
      if (r === route) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }

    if (!ilkAcilis) {
      window.scrollTo({ top: 0 });
      // Ekran okuyucu ve klavye kullanıcıları yeni bölümün başına taşınır.
      view.element.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
    }
  }

  window.addEventListener('hashchange', () => goster(false));
  goster(true);
}
