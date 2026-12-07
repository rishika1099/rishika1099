import { preload } from 'react-dom';
import type { Painting } from './whimsy';

export const PORTRAIT_PAINTING_MEDIA = '(max-width: 480px) and (max-aspect-ratio: 4/5) and (max-resolution: 3dppx)';

export function paintingAssets(painting: Painting) {
  const desktop = painting.desktopImage ?? `/art/${painting.slug}.webp`;
  return {
    desktop,
    mobile: painting.originalImage ? `/art/mobile/${painting.slug}-extended.webp` : `/art/${painting.slug}-mobile.webp`,
    original: painting.originalImage,
    mobileOriginal: painting.originalImage ? `/art/mobile/${painting.slug}.webp` : undefined,
    media: painting.originalImage ? PORTRAIT_PAINTING_MEDIA : '(max-width: 767px)',
  };
}

export function preloadPainting(painting: Painting) {
  const assets = paintingAssets(painting);
  const mobile = matchMedia(assets.media).matches;
  preload(mobile ? assets.mobile : assets.desktop, { as: 'image' });
  const original = mobile ? assets.mobileOriginal : assets.original;
  if (original) preload(original, { as: 'image' });
}
