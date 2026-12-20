/** one picture in a planted scene: centred on x (a share of the width), standing on y, h tall */
export interface Piece { name: string; x: number; y: number; h: number; flip: boolean }

/** draws a piece at its true shape; `aspect` is its width over its height */
export function Sticker({ p, width, href, aspect }: { p: Piece; width: number; href: string; aspect: number }) {
  const w = p.h * aspect;
  const x = p.x * width;
  return <image href={href} x={x - w / 2} y={p.y - p.h} width={w} height={p.h}
    transform={p.flip ? `translate(${2 * x} 0) scale(-1 1)` : undefined} />;
}
