/** A small copy of an article's Substack cover, cut to the 3:2 the covers are
 *  drawn at. Substack resizes it, so the site never carries the big original. */
export function coverThumb(url: string, width: number): string {
  const original = url.match(/https(?::|%3A)(?:\/|%2F){2}substack-post-media\.[^?\s]+$/i)?.[0];
  if (!original) return url;
  const size = `w_${width},h_${Math.round((width * 2) / 3)},c_fill,f_auto,q_auto:good,g_auto`;
  return `https://substackcdn.com/image/fetch/${size}/${original.includes("%2F") ? original : encodeURIComponent(original)}`;
}
