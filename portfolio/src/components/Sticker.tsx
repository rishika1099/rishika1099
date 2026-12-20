/** one picture in a planted scene: centred on x (a share of the width), standing on y, h tall */
export interface Piece { name: string; x: number; y: number; h: number; flip: boolean }

/** Draws a piece at its true shape. `aspect` is its width over its height; left
 * out, the piece gets a box wide enough for any of them and is fitted inside. */
export function Sticker({ p, width, href, aspect = 2 }: { p: Piece; width: number; href: string; aspect?: number }) {
  const w = p.h * aspect;
  const x = p.x * width;
  return <image href={href} x={x - w / 2} y={p.y - p.h} width={w} height={p.h}
    transform={p.flip ? `translate(${2 * x} 0) scale(-1 1)` : undefined} />;
}
