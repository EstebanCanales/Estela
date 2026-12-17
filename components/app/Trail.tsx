"use client";
import { useEffect, useRef, useState } from "react";
import type { Memory } from "./api";

/**
 * Tu estela: cada recuerdo es un punto sobre una curva, del más viejo (izquierda,
 * tenue) al más nuevo (derecha, brillante). Lo que responde a tu búsqueda se
 * enciende en azul pizarra.
 */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

export default function Trail({ memories, hits, onPick }: { memories: Memory[]; hits: Set<string>; onPick?: (id: string) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [tip, setTip] = useState<{ x: number; y: number; text: string } | null>(null);
  const state = useRef({ hits, memories, onPick, hover: -1, pts: [] as { x: number; y: number; r: number; m: Memory }[] });
  useEffect(() => {
    state.current.hits = hits;
    state.current.memories = memories;
    state.current.onPick = onPick;
  }, [hits, memories, onPick]);

  useEffect(() => {
    const el = canvas.current!, box = wrap.current!;
    const ctx = el.getContext("2d")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, raf = 0, visible = true;
    const dust = Array.from({ length: 2200 }, () => ({ t: Math.pow(Math.random(), 0.8), n: (Math.random() + Math.random() + Math.random() - 1.5) / 1.5, p: Math.random() * 6.28 }));

    const curve = (t: number, time: number) => {
      const x = W * (0.06 + 0.88 * t);
      const y = H * (0.56 + Math.sin(t * Math.PI * 1.55 + 0.7 + time * 0.00012) * 0.2 - t * 0.08);
      return [x, y];
    };

    function size() {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = box.clientWidth;
      H = box.clientHeight;
      el.width = W * dpr;
      el.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function frame(time: number) {
      const { memories, hits, hover } = state.current;
      ctx.clearRect(0, 0, W, H);
      // polvo de la estela: más abierto y tenue en la cola
      for (const d of dust) {
        const [x, y] = curve(d.t, time);
        const spread = (1 - d.t) * H * 0.24 + H * 0.025;
        const yy = y + d.n * spread + Math.sin(time * 0.0006 + d.p) * 2;
        const a = 0.06 + d.t * 0.32;
        ctx.fillStyle = `rgba(229,228,226,${a})`;
        ctx.fillRect(x + Math.cos(d.p + time * 0.0003) * 3, yy, 1.1, 1.1);
      }
      // recuerdos
      const sorted = [...memories].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      const n = sorted.length;
      const pts: typeof state.current.pts = [];
      sorted.forEach((m, i) => {
        const t = n === 1 ? 0.85 : 0.12 + (0.84 * i) / (n - 1);
        const [x, y0] = curve(t, time);
        const y = y0 + (hash(m.id) - 0.5) * H * 0.16;
        const r = 2.4 + Math.min(m.recalls, 8) * 0.35 + t * 2;
        pts.push({ x, y, r, m });
        const hit = hits.has(m.id);
        const on = hover === i;
        if (hit || on) {
          const g = ctx.createRadialGradient(x, y, 0, x, y, r * 7);
          g.addColorStop(0, hit ? "rgba(125,147,163,.55)" : "rgba(229,228,226,.35)");
          g.addColorStop(1, "rgba(125,147,163,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, r * 7, 0, 6.29);
          ctx.fill();
        }
        ctx.fillStyle = hit ? "#9fb6c6" : `rgba(229,228,226,${0.35 + t * 0.65})`;
        ctx.beginPath();
        ctx.arc(x, y, on ? r + 1.5 : r, 0, 6.29);
        ctx.fill();
      });
      state.current.pts = pts;
      if (!reduce && visible) raf = requestAnimationFrame(frame);
    }

    function move(e: PointerEvent) {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left, y = e.clientY - rect.top;
      let best = -1, bd = 22 * 22;
      state.current.pts.forEach((p, i) => {
        const d = (p.x - x) ** 2 + (p.y - y) ** 2;
        if (d < bd) { bd = d; best = i; }
      });
      state.current.hover = best;
      const p = state.current.pts[best];
      setTip(p ? { x: p.x, y: p.y, text: p.m.text } : null);
      el.style.cursor = p ? "pointer" : "";
      if (reduce) frame(performance.now());
    }
    function click() {
      const p = state.current.pts[state.current.hover];
      if (p) state.current.onPick?.(p.m.id);
    }
    function leave() {
      state.current.hover = -1;
      setTip(null);
    }

    size();
    const ro = new ResizeObserver(() => { size(); if (reduce) frame(0); });
    ro.observe(box);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(frame);
    });
    io.observe(box);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("click", click);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("click", click);
    };
  }, []);

  return (
    <div ref={wrap} className="ea-trail ea-glass">
      <canvas ref={canvas} aria-label={`Tu estela: ${memories.length} ${memories.length === 1 ? "recuerdo" : "recuerdos"}`} role="img" />
      {tip && (
        <div className="ea-tip" style={{ left: tip.x, top: tip.y }}>
          {tip.text}
        </div>
      )}
      <div className="ea-legend">
        <span>← lo más viejo</span>
        <span>lo más nuevo →</span>
      </div>
    </div>
  );
}
