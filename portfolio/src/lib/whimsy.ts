export type Painting = { slug: string; mode: number; dark: boolean; desktopImage?: string; originalImage?: string };
export const paintings: Record<string, Painting> = {
  'monet-spring-flowers': { slug: 'monet-spring-flowers', mode: 5, dark: false },
  'monet-agapanthus': { slug: 'monet-agapanthus', mode: 5, dark: false },
  'monet-lilies-1906': { slug: 'monet-lilies-1906', mode: 5, dark: false },
  'whistler-nocturne': { slug: 'whistler-nocturne', mode: 3, dark: true },
  'church-moonlight': { slug: 'church-moonlight', mode: 3, dark: true },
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
export const paintingPages = [
  { id: 'home', path: '/', defaultSlug: 'starry-night' },
  { id: 'about', path: '/about', defaultSlug: 'monet-about' },
  { id: 'work', path: '/work', defaultSlug: 'monet-work' },
  { id: 'now', path: '/now', defaultSlug: 'almond-blossom' },
  { id: 'recruiter', path: '/recruiter', defaultSlug: 'wheatfield' },
  { id: 'blog', path: '/blog', defaultSlug: 'monet-blog' },
  { id: 'technical', path: '/blog/technical', defaultSlug: 'monet-technical' },
  { id: 'poems', path: '/blog/poems', defaultSlug: 'monet-poems' },
  { id: 'photography', path: '/blog/photography', defaultSlug: 'monet-photos' },
  { id: 'contact', path: '/contact', defaultSlug: 'monet-contact' },
] as const;

// These have source records and prepared desktop/phone assets in the repo.
export const selectablePaintings = Object.values(paintings).filter(p => p.slug !== 'water-lilies');
export function paintingForPath(path: string, choices: Record<string, string> = {}): Painting | null {
  if (path.split('/').includes('edit')) return null;
  const page = paintingPages.find(page => path === page.path ||
    (page.path.startsWith('/blog/') && path.startsWith(page.path + '/')));
  if (!page) return null;
  const choice = choices[`whimsy.artwork.${page.id}`];
  return selectablePaintings.find(p => p.slug === choice) ?? paintings[page.defaultSlug];
}
