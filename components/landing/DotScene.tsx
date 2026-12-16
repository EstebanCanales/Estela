"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Pinta una escena vectorial en un lienzo oculto y la convierte en puntos de
 * seis densidades, como el filtro ASCII de los videos. Lo que se pinta en azul
 * sale en puntos color pizarra; lo demás, en blanco.
 */

export type Paint = (g: CanvasRenderingContext2D, W: number, H: number, t: number, tall: boolean) => void;

type Props = {
  paint: Paint;
  aspect: number; // ancho / alto en pantalla ancha
  aspectTall?: number; // ancho / alto en celular
  cell?: number;
  cellTall?: number;
  breakpoint?: number;
  className?: string;
  children?: ReactNode;
  fps?: number;
  onTall?: (tall: boolean) => void;
};

const LV = [0.07, 0.17, 0.3, 0.45, 0.62, 0.82];
const SS = 3; // muestras por celda en cada eje

export default function DotScene({ paint, aspect, aspectTall, cell = 7, cellTall = 6, breakpoint = 760, className = "", children, fps = 30, onTall }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const paintRef = useRef(paint);
  const tallRef = useRef(onTall);
  useEffect(() => {
    paintRef.current = paint;
    tallRef.current = onTall;
  });

  useEffect(() => {
    const el = wrap.current!, c = cv.current!;
    const ctx = c.getContext("2d")!;
    const off = document.createElement("canvas");
    const g = off.getContext("2d", { willReadFrequently: true })!;
    let W = 0, H = 0, cs = cell, cols = 0, rows = 0, tall = false;
    let raf = 0, visible = false, last = 0;
    const t0 = performance.now();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const size = () => {
      W = el.clientWidth;
      tall = W < breakpoint;
      tallRef.current?.(tall);
      H = Math.round(W / (tall && aspectTall ? aspectTall : aspect));
      el.style.height = `${H}px`;
      cs = tall ? cellTall : cell;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(W / cs); rows = Math.ceil(H / cs);
      off.width = cols * SS; off.height = rows * SS;
    };

    const frame = (now: number) => {
      const t = (now - t0) / 1000;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = "#000";
      g.fillRect(0, 0, off.width, off.height);
      g.setTransform(off.width / W, 0, 0, off.height / H, 0, 0);
      g.save();
      paintRef.current(g, W, H, t, tall);
      g.restore();
      const px = g.getImageData(0, 0, off.width, off.height).data;
      const ow = off.width;
      const white: number[][] = LV.map(() => []);
      const blue: number[][] = LV.map(() => []);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        let r = 0, gg = 0, b = 0;
        for (let sy = 0; sy < SS; sy++) {
          let o = ((j * SS + sy) * ow + i * SS) * 4;
          for (let sx = 0; sx < SS; sx++, o += 4) { r += px[o]; gg += px[o + 1]; b += px[o + 2]; }
        }
        const n = SS * SS * 255;
        r /= n; gg /= n; b /= n;
        const v = Math.max(r, gg, b);
        if (v < LV[0] * 0.6) continue;
        let k = 0;
        while (k < LV.length - 1 && v > (LV[k] + LV[k + 1]) / 2) k++;
        (b - r > 0.12 ? blue : white)[k].push(j * cols + i);
      }
      ctx.clearRect(0, 0, W, H);
      const dot = (lists: number[][], color: (k: number) => string) => {
        lists.forEach((list, k) => {
          if (!list.length) return;
          ctx.fillStyle = color(k);
          ctx.beginPath();
          const rad = cs * 0.5 * Math.sqrt(LV[k]);
          for (const q of list) {
            const x = (q % cols) * cs + cs / 2, y = Math.floor(q / cols) * cs + cs / 2;
            ctx.moveTo(x + rad, y);
            ctx.arc(x, y, rad, 0, Math.PI * 2);
          }
          ctx.fill();
        });
      };
      dot(white, (k) => `rgba(229,228,226,${0.42 + k * 0.116})`);
      dot(blue, (k) => `rgba(125,147,163,${0.5 + k * 0.1})`);
    };

    const loop = (now: number) => {
      if (now - last >= 1000 / fps - 2) { last = now; frame(now); }
      if (visible && !reduce) raf = requestAnimationFrame(loop);
    };
    size(); frame(performance.now());
    const ro = new ResizeObserver(() => { const w = el.clientWidth; if (w !== W) { size(); frame(performance.now()); } });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible && !reduce) raf = requestAnimationFrame(loop);
    }, { rootMargin: "120px" });
    io.observe(el);
    return () => { ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf); };
  }, [aspect, aspectTall, cell, cellTall, breakpoint, fps]);

  return (
    <div ref={wrap} className={`gx-dots ${className}`}>
      <canvas ref={cv} className="absolute inset-0 h-full w-full" aria-hidden="true" />
      {children}
    </div>
  );
}

/* ---------- ayudas isométricas ---------- */

export const COS = Math.cos(Math.PI / 6);

/** Proyección isométrica: x hacia abajo-derecha, y hacia abajo-izquierda, z hacia arriba. */
export function iso(ox: number, oy: number, s: number) {
  return (x: number, y: number, z = 0): [number, number] => [ox + (x - y) * COS * s, oy + (x + y) * 0.5 * s - z * s];
}

export type Iso = ReturnType<typeof iso>;

function poly(g: CanvasRenderingContext2D, pts: [number, number][]) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
}

/** Caja isométrica con tres caras sombreadas y aristas claras. */
export function box(
  g: CanvasRenderingContext2D, P: Iso,
  x: number, y: number, z: number, w: number, d: number, h: number,
  o: { top?: string; left?: string; right?: string; edge?: string; lw?: number } = {},
) {
  const top: [number, number][] = [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)];
  const left: [number, number][] = [P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)];
  const right: [number, number][] = [P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)];
  g.fillStyle = o.left ?? "rgb(70,70,70)"; poly(g, left); g.fill();
  g.fillStyle = o.right ?? "rgb(110,110,110)"; poly(g, right); g.fill();
  g.fillStyle = o.top ?? "rgb(170,170,170)"; poly(g, top); g.fill();
  if (o.edge) {
    g.strokeStyle = o.edge; g.lineWidth = o.lw ?? 1.6; g.lineJoin = "round";
    poly(g, top); g.stroke();
    g.beginPath();
    for (const [a, b] of [[P(x, y + d, z), P(x, y + d, z + h)], [P(x + w, y + d, z), P(x + w, y + d, z + h)], [P(x + w, y, z), P(x + w, y, z + h)]]) {
      g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]);
    }
    g.moveTo(...P(x, y + d, z)); g.lineTo(...P(x + w, y + d, z)); g.lineTo(...P(x + w, y, z));
    g.stroke();
  }
}

/** Rombo plano (una baldosa) a la altura z. */
export function tile(g: CanvasRenderingContext2D, P: Iso, x: number, y: number, z: number, w: number, d: number, fill?: string, stroke?: string, lw = 1.4) {
  const pts: [number, number][] = [P(x, y, z), P(x + w, y, z), P(x + w, y + d, z), P(x, y + d, z)];
  if (fill) { g.fillStyle = fill; poly(g, pts); g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; poly(g, pts); g.stroke(); }
}

/** Línea punteada isométrica entre dos puntos, con un pulso que viaja. */
export function path(g: CanvasRenderingContext2D, a: [number, number], b: [number, number], t: number, color = "rgb(120,120,120)", pulse = "rgb(90,140,255)", lw = 2) {
  g.strokeStyle = color; g.lineWidth = lw; g.setLineDash([lw * 1.2, lw * 2.6]);
  g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
  g.setLineDash([]);
  const p = t % 1;
  const x = a[0] + (b[0] - a[0]) * p, y = a[1] + (b[1] - a[1]) * p;
  const r = lw * 3.2;
  const gr = g.createRadialGradient(x, y, 0, x, y, r * 2.2);
  gr.addColorStop(0, pulse); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.2, 0, Math.PI * 2); g.fill();
}
