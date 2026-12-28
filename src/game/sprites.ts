// Small SVG drawings for the effects canvas (the imps, the boss and what they drop). Each is
// rasterized once into a canvas of its own, which is quick to draw every frame.

export const INK = '#1c140c', HORN = '#efe3c4', RED = '#e0484f';
export const line = (d: string, w: number) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const shape = (d: string, fill: string, w = 2.6) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`;
export const dot = (x: number, y: number, rx: number, ry: number, fill: string, w = 2.4) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${INK}" stroke-width="${w}"/>`;

export const sprites: Record<string, HTMLCanvasElement> = {};   // key -> canvas, once it has been drawn
// `body` is SVG markup in drawing units; x, y, w, h frame it; z is the raster's pixels per unit.
export function sprite(key: string, body: string, { w, h, x = 0, y = 0, z = 1.25 }: { w: number; h: number; x?: number; y?: number; z?: number }) {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = Math.round(w * z); c.height = Math.round(h * z);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    sprites[key] = c;
  };
  img.src = 'data:image/svg+xml,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w * z}" height="${h * z}">${body}</svg>`);
}
