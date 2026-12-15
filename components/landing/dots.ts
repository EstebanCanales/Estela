// Motor de puntos para la landing de Genio.
// Todo se pinta en un buffer de píxeles (ImageData) con mezcla "máximo",
// en una retícula fija para que se vea tramado, como ASCII hecho de puntos.

export type RGB = [number, number, number];

export const ALABASTER: RGB = [229, 228, 226];
export const SLATE: RGB = [125, 147, 163];
export const ONYX: RGB = [10, 10, 10];

export class DotBuffer {
  w = 0;
  h = 0;
  dpr = 1;
  private img: ImageData | null = null;
  private px: Uint8ClampedArray | null = null;
  readonly ctx: CanvasRenderingContext2D;

  constructor(private canvas: HTMLCanvasElement, private bg: RGB = ONYX) {
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("Canvas 2D no disponible");
    this.ctx = ctx;
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(r.width * this.dpr));
    const h = Math.max(1, Math.round(r.height * this.dpr));
    if (w === this.w && h === this.h) return false;
    this.w = this.canvas.width = w;
    this.h = this.canvas.height = h;
    this.img = this.ctx.createImageData(w, h);
    this.px = this.img.data;
    return true;
  }

  clear() {
    const p = this.px;
    if (!p) return;
    const [r, g, b] = this.bg;
    for (let i = 0; i < p.length; i += 4) {
      p[i] = r; p[i + 1] = g; p[i + 2] = b; p[i + 3] = 255;
    }
  }

  /** Pinta un cuadrado de lado s (px de dispositivo) en x,y, con intensidad 0..1. */
  dot(x: number, y: number, s: number, k: number, c: RGB = ALABASTER) {
    const p = this.px;
    if (!p || k <= 0.01) return;
    const x0 = x | 0, y0 = y | 0;
    const x1 = Math.min(this.w, x0 + s), y1 = Math.min(this.h, y0 + s);
    if (x1 <= 0 || y1 <= 0) return;
    const r = c[0] * k, g = c[1] * k, b = c[2] * k;
    for (let yy = Math.max(0, y0); yy < y1; yy++) {
      let i = (yy * this.w + Math.max(0, x0)) * 4;
      for (let xx = Math.max(0, x0); xx < x1; xx++, i += 4) {
        if (r > p[i]) p[i] = r;
        if (g > p[i + 1]) p[i + 1] = g;
        if (b > p[i + 2]) p[i + 2] = b;
      }
    }
  }

  /** Suma luz con reparto bilineal: un punto fino, subpíxel, que se acumula
   *  donde hay muchos (así salen las figuras de partículas nítidas). */
  add(x: number, y: number, k: number, c: RGB = ALABASTER) {
    const p = this.px;
    if (!p || k <= 0.004) return;
    const w = this.w, h = this.h;
    if (x < 0 || y < 0 || x >= w - 1 || y >= h - 1) return;
    const x0 = x | 0, y0 = y | 0;
    const fx = x - x0, fy = y - y0;
    const r = c[0] * k, g = c[1] * k, b = c[2] * k;
    const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
    let i = (y0 * w + x0) * 4;
    p[i] += r * w00; p[i + 1] += g * w00; p[i + 2] += b * w00;
    p[i + 4] += r * w10; p[i + 5] += g * w10; p[i + 6] += b * w10;
    i += w * 4;
    p[i] += r * w01; p[i + 1] += g * w01; p[i + 2] += b * w01;
    p[i + 4] += r * w11; p[i + 5] += g * w11; p[i + 6] += b * w11;
  }

  /** Borrado rápido con el color de fondo. */
  fastClear() {
    const p = this.px;
    if (!p) return;
    const u = new Uint32Array(p.buffer, p.byteOffset, p.length >> 2);
    const [r, g, b] = this.bg;
    u.fill((255 << 24) | (b << 16) | (g << 8) | r);
  }

  flush() {
    if (this.img) this.ctx.putImageData(this.img, 0, 0);
  }
}

// Ruido barato y determinista
export function rand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function folds(x: number, y: number, z: number) {
  // Patrón de circunvoluciones: suma de senos girados, da surcos tipo cerebro
  const a = Math.sin(x * 7.1 + Math.sin(y * 5.3) * 1.6 + z * 2.2);
  const b = Math.sin(y * 8.3 + Math.sin(z * 6.1) * 1.4 - x * 1.7);
  const c = Math.sin(z * 7.7 + Math.sin(x * 4.9) * 1.8 + y * 2.9);
  return (a + b + c) / 3;
}

// Matriz Bayer 4x4 para tramado ordenado
export const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

/** Arranca un bucle de animación que se pausa fuera de pantalla. */
export function runLoop(
  canvas: HTMLCanvasElement,
  frame: (t: number, dt: number) => void,
  onResize: () => void,
) {
  let raf = 0;
  let visible = true;
  let last = performance.now();
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    frame(now / 1000, reduce ? 0 : dt);
    if (visible && !reduce) raf = requestAnimationFrame(tick);
  };

  const io = new IntersectionObserver(([e]) => {
    const was = visible;
    visible = e.isIntersecting;
    if (visible && !was) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  });
  io.observe(canvas);

  const ro = new ResizeObserver(() => {
    onResize();
    if (reduce) frame(performance.now() / 1000, 0);
  });
  ro.observe(canvas);

  onResize();
  raf = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
  };
}
