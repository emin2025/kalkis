import { h, prefersReducedMotion } from '../core/dom';
import { icon, Icons } from '../core/icons';

export interface VideoKaynagi {
  src: string;
  /** Kodek bilgisiyle: oynatamayan tarayıcı kaynağı atlar ve sıradakine geçer. */
  type: string;
  /** Ör. "(max-width: 900px)": küçük ekrana küçük dosya. */
  media?: string;
}

export interface ArkaPlanVideosu {
  video: HTMLVideoElement;
  /** Durdur/oynat düğmesi (WCAG 2.2.2: kendiliğinden oynayan içerik durdurulabilmeli). */
  dugme: HTMLButtonElement;
  destroy: () => void;
}

interface Secenekler {
  kaynaklar: readonly VideoKaynagi[];
  poster: string;
  className: string;
  /** Ekran okuyucunun duyacağı ad, ör. "arka plan videosunu". */
  ad: string;
  preload?: 'auto' | 'metadata' | 'none';
}

function veriTasarrufuAcik(): boolean {
  const baglanti = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return baglanti?.saveData === true;
}

/**
 * Sessiz, döngülü, dekoratif arka plan videosu.
 * - Hareket azaltma tercihinde veya veri tasarrufu açıkken kendiliğinden oynamaz; poster görünür.
 * - Ekran dışındayken durur (pil ve işlemci için), görünür olunca sürer.
 * - Kullanıcı durdurduysa, görünür olsa da durmuş kalır.
 */
export function arkaPlanVideosu(secenekler: Secenekler): ArkaPlanVideosu {
  const video = h('video', {
    class: secenekler.className,
    attrs: {
      poster: secenekler.poster,
      preload: secenekler.preload ?? 'metadata',
      muted: true,
      loop: true,
      playsinline: true,
      disablepictureinpicture: true,
      disableremoteplayback: true,
      'aria-hidden': 'true',
      tabindex: -1,
    },
  });
  // Otomatik oynatma kuralları özelliğe (property) bakar; öznitelik tek başına yetmez.
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  for (const k of secenekler.kaynaklar) {
    video.append(h('source', { attrs: { src: k.src, type: k.type, media: k.media } }));
  }
  video.addEventListener('playing', () => video.classList.add('oynuyor'));

  let durduruldu = prefersReducedMotion() || veriTasarrufuAcik();
  let gorunur = false;

  const ikonKabi = h('span', { class: 'video-dugme__ikon' });
  const dugme = h('button', { class: 'video-dugme', attrs: { type: 'button' } }, ikonKabi);

  function dugmeyiGuncelle(): void {
    dugme.setAttribute(
      'aria-label',
      durduruldu ? `${secenekler.ad} oynat` : `${secenekler.ad} durdur`,
    );
    ikonKabi.replaceChildren(icon(durduruldu ? Icons.Play : Icons.Pause, 16, 'icon', 2));
  }

  function uygula(): void {
    if (gorunur && !durduruldu) {
      // Oynatılamazsa (kodek, tarayıcı kuralı) poster görünür kalır; hata kullanıcıya yansımaz.
      video.play().catch(() => undefined);
    } else {
      video.pause();
    }
  }

  dugme.addEventListener('click', () => {
    durduruldu = !durduruldu;
    dugmeyiGuncelle();
    uygula();
  });

  const gozcu = new IntersectionObserver(
    (girdiler) => {
      for (const girdi of girdiler) gorunur = girdi.isIntersecting;
      uygula();
    },
    { threshold: 0.05 },
  );
  gozcu.observe(video);
  dugmeyiGuncelle();

  return {
    video,
    dugme,
    destroy: () => {
      gozcu.disconnect();
      video.pause();
      // İndirmeyi de durdur: kaynakları bırak.
      video.replaceChildren();
      video.load();
    },
  };
}
