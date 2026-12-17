"use client";

import { useEffect, useRef, useState } from "react";
import { LOGOS } from "./logos";

/**
 * Las IAs conectadas a Estela, como nodos que giran despacio alrededor del
 * centro en dos órbitas inclinadas, una en cada sentido. Sin brillo: trazos
 * finos, círculos y los logos en línea. La profundidad solo cambia el tamaño
 * y la opacidad de cada nodo.
 */

const AIS = [
  { name: "Claude", orbit: 0, phase: 0 },
  { name: "Cursor", orbit: 0, phase: 1 / 3 },
  { name: "Gemini", orbit: 0, phase: 2 / 3 },
  { name: "Copilot", orbit: 1, phase: 1 / 6 },
  { name: "Perplexity", orbit: 1, phase: 1 / 2 },
  { name: "Tu agente", orbit: 1, phase: 5 / 6 },
];

// rx, ry y vueltas por minuto (el signo da el sentido)
const ORBITS = {
  wide: [
    { rx: 190, ry: 84, rpm: 1.1 },
    { rx: 380, ry: 124, rpm: -0.7 },
  ],
  tall: [
    { rx: 120, ry: 82, rpm: 1.1 },
    { rx: 200, ry: 160, rpm: -0.7 },
  ],
};

export default function AiHub() {
  const [tall, setTall] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const nodes = useRef<(SVGGElement | null)[]>([]);
  const lines = useRef<(SVGLineElement | null)[]>([]);

  const W = tall ? 460 : 1000;
  const H = tall ? 460 : 400;
  const cx = W / 2, cy = H / 2;

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 760px)");
    const on = () => setTall(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  useEffect(() => {
    const orbits = ORBITS[tall ? "tall" : "wide"];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, t0 = performance.now(), paused = 0;

    const place = (sec: number) => {
      const depthOf: number[] = [];
      AIS.forEach((a, i) => {
        const o = orbits[a.orbit];
        const ang = (a.phase + (sec * o.rpm) / 60) * Math.PI * 2;
        const x = cx + Math.cos(ang) * o.rx;
        const y = cy + Math.sin(ang) * o.ry;
        const depth = (Math.sin(ang) + 1) / 2; // 0 atrás, 1 adelante
        depthOf[i] = depth;
        const s = 0.78 + depth * 0.3;
        const g = nodes.current[i];
        if (g) {
          g.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(3)})`);
          g.style.opacity = (0.45 + depth * 0.55).toFixed(2);
        }
        const l = lines.current[i];
        if (l) {
          l.setAttribute("x2", x.toFixed(1));
          l.setAttribute("y2", y.toFixed(1));
          l.style.opacity = (0.08 + depth * 0.14).toFixed(2);
        }
      });
      // los de adelante tapan a los de atrás
      const layer = wrap.current?.querySelector(".gx-orb__nodes");
      if (layer) {
        AIS.map((_, i) => i)
          .sort((a, b) => depthOf[a] - depthOf[b])
          .forEach((i) => { const n = nodes.current[i]; if (n) layer.appendChild(n); });
      }
    };

    const tick = (now: number) => {
      place((now - t0) / 1000);
      raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(([e]) => {
      if (reduce) return;
      if (e.isIntersecting && !raf) { if (paused) t0 += performance.now() - paused; raf = requestAnimationFrame(tick); }
      if (!e.isIntersecting && raf) { cancelAnimationFrame(raf); raf = 0; paused = performance.now(); }
    });

    place(0);
    if (wrap.current) io.observe(wrap.current);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [tall, cx, cy]);

  const orbits = ORBITS[tall ? "tall" : "wide"];

  return (
    <div ref={wrap} className="gx-orb gx-reveal">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Claude, Cursor, Gemini, Copilot, Perplexity y tu agente conectados a Estela">
        {orbits.map((o, i) => (
          <ellipse key={i} cx={cx} cy={cy} rx={o.rx} ry={o.ry} className="gx-orb__ring" />
        ))}
        {AIS.map((a, i) => (
          <line key={a.name} ref={(el) => { lines.current[i] = el; }} x1={cx} y1={cy} x2={cx} y2={cy} className="gx-orb__line" />
        ))}

        <g className="gx-orb__core" transform={`translate(${cx} ${cy})`}>
          <circle r="26" className="gx-orb__corering" />
          <circle r="5" className="gx-orb__dot" />
          <text y={tall ? 46 : -40} className="gx-orb__label gx-orb__label--core">estela</text>
        </g>

        <g className="gx-orb__nodes">
          {AIS.map((a, i) => (
            <g key={a.name} ref={(el) => { nodes.current[i] = el; }} className="gx-orb__node">
              <circle r="22" className="gx-orb__disc" />
              {LOGOS[a.name] ? (
                <path d={LOGOS[a.name]} transform="translate(-9 -9) scale(0.75)" className="gx-orb__logo" fillRule="evenodd" />
              ) : (
                <path d="M-8 -5 L-2 0 L-8 5 M0 6 H8" className="gx-orb__term" />
              )}
              <text y="40" className="gx-orb__label">{a.name}</text>
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
