"use client";

import { useEffect, useRef } from "react";
import { runLoop } from "./dots";

/**
 * Rejilla de puntos finos que se apaga hacia el centro y se enciende
 * en olas lentas y cerca del cursor. Fondo del hero.
 */
export default function DotGrid({ gap = 22, className = "" }: { gap?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let W = 0, H = 0, dpr = 1;
    let mx = -9999, my = -9999;

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mx = (e.clientX - r.left) * dpr;
      my = (e.clientY - r.top) * dpr;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const frame = (t: number) => {
      if (!W) return;
      ctx.clearRect(0, 0, W, H);
      const g = gap * dpr;
      const cols = Math.ceil(W / g), rows = Math.ceil(H / g);
      const cx = W / 2, cy = H * 0.45;
      const R = 140 * dpr;
      for (let j = 0; j <= rows; j++) {
        for (let i = 0; i <= cols; i++) {
          const x = i * g + g / 2, y = j * g + g / 2;
          // se apaga hacia el centro, donde va el texto
          const nx = (x - cx) / (W * 0.5), ny = (y - cy) / (H * 0.6);
          const edge = Math.min(1, Math.max(0, Math.hypot(nx, ny) - 0.35) * 1.4);
          const wave = 0.5 + 0.5 * Math.sin(i * 0.35 + j * 0.22 - t * 0.9) * Math.sin(j * 0.17 - t * 0.5);
          let a = edge * (0.08 + wave * 0.5);
          const d = Math.hypot(x - mx, y - my);
          if (d < R) a = Math.max(a, (1 - d / R) * 0.9);
          if (a < 0.03) continue;
          const s = (a > 0.55 ? 1.6 : 1.1) * dpr;
          ctx.fillStyle = `rgba(229,228,226,${a.toFixed(3)})`;
          ctx.fillRect(x - s / 2, y - s / 2, s, s);
        }
      }
      // un brillo de color, muy leve
      const gr = ctx.createRadialGradient(W * 0.62, H * 0.18, 0, W * 0.62, H * 0.18, W * 0.18);
      gr.addColorStop(0, "rgba(125,147,163,0.10)");
      gr.addColorStop(1, "rgba(125,147,163,0)");
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, W, H);
    };

    const stop = runLoop(canvas, frame, () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.width = Math.max(1, Math.round(r.width * dpr));
      H = canvas.height = Math.max(1, Math.round(r.height * dpr));
    });
    return () => {
      stop();
      window.removeEventListener("pointermove", onMove);
    };
  }, [gap]);

  return <canvas ref={ref} className={`gx-dotgrid block h-full w-full ${className}`} aria-hidden="true" />;
}
