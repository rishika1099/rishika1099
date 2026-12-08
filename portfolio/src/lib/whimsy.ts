export type Painting = { slug: string; mode: number; dark: boolean; desktopImage?: string; originalImage?: string };
const paintings: Record<string, Painting> = {
  'monet-about': { slug: 'monet-about', desktopImage: '/art/originals/monet-about-extended.webp', originalImage: '/art/originals/monet-about.webp', mode: 5, dark: false },
  'monet-blog': { slug: 'monet-blog', desktopImage: '/art/originals/monet-blog-extended.webp', originalImage: '/art/originals/monet-blog.webp', mode: 5, dark: false },
  'monet-technical': { slug: 'monet-technical', desktopImage: '/art/originals/monet-technical-extended.webp', originalImage: '/art/originals/monet-technical.webp', mode: 5, dark: false },
  'monet-poems': { slug: 'monet-poems', desktopImage: '/art/originals/monet-poems-extended.webp', originalImage: '/art/originals/monet-poems.webp', mode: 5, dark: true },
  'monet-contact': { slug: 'monet-contact', desktopImage: '/art/originals/monet-contact-extended.webp', originalImage: '/art/originals/monet-contact.webp', mode: 5, dark: false },
  'monet-photos': { slug: 'monet-photos', desktopImage: '/art/originals/monet-photos-extended.webp', originalImage: '/art/originals/monet-photos.webp', mode: 5, dark: false },
  'monet-work': { slug: 'monet-work', mode: 5, dark: false, desktopImage: '/art/originals/monet-work-extended.webp', originalImage: '/art/originals/monet-work.webp' },
  'starry-night': { slug: 'starry-night', mode: 0, dark: true },
  'almond-blossom': { slug: 'almond-blossom', mode: 1, dark: false },
  'water-lilies': { slug: 'water-lilies', mode: 3, dark: false },
  'wheatfield': { slug: 'wheatfield', mode: 2, dark: false },
  'rhone': { slug: 'rhone', mode: 3, dark: true },
  'irises': { slug: 'irises', mode: 1, dark: false },
  'cafe-terrace': { slug: 'cafe-terrace', mode: 4, dark: false },
  'sunflowers': { slug: 'sunflowers', mode: 1, dark: false, desktopImage: '/art/sunflowers-wide.webp' },
};
export function paintingForPath(path: string): Painting | null {
  if (path.split('/').includes('edit')) return null;
  if (path === '/') return paintings['starry-night'];
  if (path === '/about') return paintings['monet-about'];
  // the recruiter page is the work page for one reader, so it shares its art
  if (path === '/work' || path === '/recruiter') return paintings['monet-work'];
  if (path.startsWith('/blog/poems')) return paintings['monet-poems'];
  if (path.startsWith('/blog/photography')) return paintings['monet-photos'];
  if (path.startsWith('/blog/technical')) return paintings['monet-technical'];
  if (path === '/blog') return paintings['monet-blog'];
  if (path === '/contact') return paintings['monet-contact'];
  return null;
}
