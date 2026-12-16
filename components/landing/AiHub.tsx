"use client";

import { useEffect, useRef, useState } from "react";
import { LogoMark } from "./Logo";

/**
 * Todas las IAs conectadas a Estela, dibujado con puntos (como ASCII).
 * Cada línea es una fila de puntos; un pulso viaja de cada IA al centro.
 */

const NAMES = ["Claude", "ChatGPT", "Cursor", "Gemini", "Copilot", "Tu agente"];
type P = [number, number];
const WIDE: P[] = [[0.11, 0.17], [0.07, 0.5], [0.11, 0.83], [0.89, 0.17], [0.93, 0.5], [0.89, 0.83]];
const TALL: P[] = [[0.2, 0.08], [0.5, 0.05], [0.8, 0.08], [0.2, 0.92], [0.5, 0.95], [0.8, 0.92]];

function hash(i: number) {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export default function AiHub() {
  const wrap = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const [tall, setTall] = useState(false);

  useEffect(() => {
    const el = wrap.current!, c = cv.current!;
    const ctx = c.getContext("2d")!;
    let W = 0, H = 0, cell = 9, cols = 0, rows = 0;
    let base = new Float32Array(0), seg = new Int8Array(0), tt = new Float32Array(0), near = new Float32Array(0);
    let raf = 0, visible = false, t0 = performance.now();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const build = () => {
      const r = el.getBoundingClientRect();
      W = r.width; H = r.height;
      const isTall = W < 760;
      setTall(isTall);
      const nodes = (isTall ? TALL : WIDE).map(([x, y]) => [x * W, y * H] as P);
      const C: P = [W / 2, H / 2];
      cell = isTall ? 7 : 9;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(W / cell); rows = Math.ceil(H / cell);
      const N = cols * rows;
      base = new Float32Array(N); seg = new Int8Array(N).fill(-1); tt = new Float32Array(N); near = new Float32Array(N);
      const cr = Math.min(W, H) * (isTall ? 0.16 : 0.15);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const k = j * cols + i, x = i * cell + cell / 2, y = j * cell + cell / 2;
        let v = hash(k) > 0.93 ? 0.05 + hash(k + 9) * 0.08 : 0;
        // centro: disco lleno y anillos
        const dc = Math.hypot(x - C[0], y - C[1]);
        v = Math.max(v,
          Math.exp(-(((dc - cr * 0.98) / (cell * 0.75)) ** 2)) * 0.95,
          Math.exp(-(((dc - cr * 1.38) / (cell * 0.8)) ** 2)) * 0.4,
          Math.exp(-(((dc - cr * 1.85) / (cell * 0.8)) ** 2)) * 0.18);
        // líneas hacia cada IA
        let best = 1e9;
        nodes.forEach((n, s) => {
          const dx = C[0] - n[0], dy = C[1] - n[1], L2 = dx * dx + dy * dy;
          const u = Math.max(0, Math.min(1, ((x - n[0]) * dx + (y - n[1]) * dy) / L2));
          const d = Math.hypot(x - (n[0] + u * dx), y - (n[1] + u * dy));
          if (d < best) { best = d; seg[k] = s; tt[k] = u; }
          const dn = Math.hypot(x - n[0], y - n[1]);
          v = Math.max(v, Math.exp(-((dn / (cell * 4.5)) ** 2)) * 0.5);
        });
        const w = dc < cr * 1.02 ? 0 : Math.max(0, 1 - best / (cell * 0.95));
        near[k] = w;
        v = Math.max(v, w * 0.34);
        base[k] = v;
      }
    };

    const LV = [0.06, 0.16, 0.28, 0.42, 0.58, 0.78];
    const draw = (now: number) => {
      const time = (now - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      const buckets: number[][] = LV.map(() => []);
      for (let k = 0; k < base.length; k++) {
        let v = base[k];
        if (near[k] > 0 && seg[k] >= 0) {
          const p = 1 - ((time * 0.32 + seg[k] * 0.173) % 1);
          const g = Math.exp(-(((tt[k] - (1 - p)) * 14) ** 2));
          v = Math.max(v, near[k] * (0.34 + 0.66 * g));
        }
        if (v < 0.04) continue;
        let b = 0;
        while (b < LV.length - 1 && v > LV[b] + (LV[b + 1] - LV[b]) / 2) b++;
        buckets[b].push(k);
      }
      buckets.forEach((list, b) => {
        if (!list.length) return;
        ctx.fillStyle = b > 3 ? "rgba(229,228,226,.95)" : `rgba(229,228,226,${0.35 + b * 0.14})`;
        ctx.beginPath();
        const rad = cell * 0.48 * Math.sqrt(LV[b]);
        for (const k of list) {
          const x = (k % cols) * cell + cell / 2, y = Math.floor(k / cols) * cell + cell / 2;
          ctx.moveTo(x + rad, y);
          ctx.arc(x, y, rad, 0, Math.PI * 2);
        }
        ctx.fill();
      });
    };

    const loop = (now: number) => { draw(now); if (visible && !reduce) raf = requestAnimationFrame(loop); };
    build(); draw(performance.now());
    const ro = new ResizeObserver(() => { build(); draw(performance.now()); });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible && !reduce) raf = requestAnimationFrame(loop);
    }, { rootMargin: "120px" });
    io.observe(el);
    return () => { ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf); };
  }, []);

  const pos = tall ? TALL : WIDE;
  return (
    <div ref={wrap} className="gx-hub gx-reveal">
      <canvas ref={cv} className="absolute inset-0 h-full w-full" aria-hidden="true" />
      <div className="gx-hub__core" aria-label="Estela">
        <LogoMark size={tall ? 30 : 40} />
      </div>
      {NAMES.map((n, i) => (
        <span key={n} className="gx-hub__ai" style={{ left: `${pos[i][0] * 100}%`, top: `${pos[i][1] * 100}%` }}>
          {n}
        </span>
      ))}
    </div>
  );
}
