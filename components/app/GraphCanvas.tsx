"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { aiName } from "./api";

export type Node = {
  id: string;
  type: "yo" | "ia" | "sesion" | "recuerdo";
  label: string;
  kind?: string;
  recalls?: number;
  at?: string;
  born?: string;
  source?: string;
};
export type Link = { source: string | Node; target: string | Node; type: "ia" | "sesion" | "tema" };

/** Colores de cada punto: casi todo gris; el color solo distingue. */
export const COLOR: Record<string, string> = {
  yo: "#ecebe9",
  ia: "#9bb6cb",
  sesion: "#8a8a8a",
  dato: "#8a9197",
  preferencia: "#7f8b95",
  decision: "#938c80",
  proyecto: "#88827a",
  persona: "#8e8792",
};

const KIND_ORDER = ["dato", "preferencia", "decision", "proyecto", "persona"];
const idOf = (v: string | Node) => (typeof v === "string" ? v : v.id);
const colorOf = (n: Node) => COLOR[n.type === "recuerdo" ? n.kind || "dato" : n.type];

type P = { x: number; y: number };

/**
 * La memoria como un diagrama: un árbol ordenado de izquierda a derecha
 * (tú → tus IAs → sesiones → recuerdos) con codos en ángulo recto, y a la
 * derecha un diagrama de arcos con los recuerdos que hablan de lo mismo.
 * En chico, o en pantallas angostas, el mismo diagrama va de arriba hacia abajo.
 */
export default function GraphCanvas({
  data,
  lit,
  off,
  pick,
  onPick,
  until,
  mini = false,
}: {
  data: { nodes: Node[]; links: Link[] };
  lit: Set<string> | null;
  off?: Set<string>;
  pick?: string | null;
  onPick: (n: Node | null) => void;
  /** Línea de tiempo: solo se ve lo que existía hasta este momento (ms). */
  until?: number | null;
  /** Versión chica, sin nombres, para la página Memoria. */
  mini?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [hover, setHover] = useState<string | null>(null);

  useEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const horiz = mini || size.w < 640;
  const labels = !horiz;

  const L = useMemo(() => {
    const { w, h } = size;
    if (!w || !h) return null;
    const byId = new Map(data.nodes.map((n) => [n.id, n]));
    const parent = new Map<string, string>();
    for (const l of data.links) if (l.type !== "tema") parent.set(idOf(l.target), idOf(l.source));
    const born = (n: Node) => (n.born ? Date.parse(n.born) : 0);
    const shown = (n: Node) => n.type !== "recuerdo" || !off?.has(n.kind || "");
    const kids = (id: string, type: Node["type"]) =>
      data.nodes.filter((n) => n.type === type && parent.get(n.id) === id && shown(n));
    const byKind = (a: Node, b: Node) =>
      KIND_ORDER.indexOf(a.kind || "dato") - KIND_ORDER.indexOf(b.kind || "dato") || born(a) - born(b);

    // Orden de las hojas: por IA, luego por sesión, luego por tipo. Así los codos no se cruzan.
    type Slot = { node: Node | null; group: number };
    const slots: Slot[] = [];
    let group = 0;
    const ias = data.nodes.filter((n) => n.type === "ia").sort((a, b) => a.label.localeCompare(b.label));
    for (const ia of ias) {
      const ss = kids(ia.id, "sesion").sort((a, b) => born(a) - born(b));
      for (const s of ss) {
        const ms = kids(s.id, "recuerdo").sort(byKind);
        if (!ms.length) slots.push({ node: null, group });
        for (const m of ms) slots.push({ node: m, group });
        group++;
      }
      const direct = kids(ia.id, "recuerdo").sort(byKind);
      for (const m of direct) slots.push({ node: m, group });
      if (direct.length) group++;
      if (!ss.length && !direct.length) slots.push({ node: null, group: group++ });
    }

    // Eje de las hojas (alto en vertical, ancho en horizontal) y columnas del árbol.
    const along = horiz ? w : h;
    const across = horiz ? h : w;
    const a0 = horiz ? (mini ? 14 : 16) : 40;
    const a1 = horiz ? (mini ? 14 : 16) : 44;
    const gap = 1.6;
    const units = Math.max(1, slots.length - 1 + Math.max(0, group - 1) * (gap - 1));
    const step = (along - a0 - a1) / units;
    const pos = new Map<string, number>();
    const slotPos: number[] = [];
    let cur = a0;
    slots.forEach((s, i) => {
      if (i > 0) cur += s.group !== slots[i - 1].group ? step * gap : step;
      slotPos.push(cur);
      if (s.node) pos.set(s.node.id, cur);
    });

    let cols: number[]; // yo, ia, sesion, recuerdo
    let rail: number;
    let arcMax: number;
    if (horiz) {
      const top = mini ? 16 : 22;
      const leaf = across * (mini ? 0.56 : 0.5);
      cols = [top, top + (leaf - top) / 3, top + ((leaf - top) * 2) / 3, leaf];
      rail = leaf;
      arcMax = across - leaf - (mini ? 10 : 76);
    } else {
      const arcZone = Math.min(190, across * 0.2);
      rail = across - arcZone;
      cols = [26, across * 0.15, across * 0.3, across * 0.44];
      arcMax = arcZone - 14;
    }
    const pt = (c: number, v: number): P => (horiz ? { x: v, y: c } : { x: c, y: v });

    // Sesiones e IAs se centran sobre sus hijos; tú, sobre tus IAs.
    const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;
    let ph = 0;
    const holes = slots.map((s, i) => (s.node ? -1 : i)).filter((i) => i >= 0);
    for (const ia of ias) {
      const ss = kids(ia.id, "sesion").sort((a, b) => born(a) - born(b));
      const under: number[] = [];
      for (const s of ss) {
        const ms = kids(s.id, "recuerdo").map((m) => pos.get(m.id)!).filter((v) => v !== undefined);
        const v = ms.length ? mean(ms) : slotPos[holes[ph++]];
        pos.set(s.id, v);
        under.push(v);
      }
      for (const m of kids(ia.id, "recuerdo")) under.push(pos.get(m.id)!);
      pos.set(ia.id, under.length ? mean(under) : slotPos[holes[ph++]]);
    }
    pos.set("yo", ias.length ? mean(ias.map((i) => pos.get(i.id)!)) : along / 2);

    const col = { yo: cols[0], ia: cols[1], sesion: cols[2], recuerdo: cols[3] };
    const at = new Map<string, P>();
    for (const n of data.nodes) {
      const v = pos.get(n.id);
      if (v !== undefined && shown(n)) at.set(n.id, pt(col[n.type], v));
    }

    // Árbol: codos en ángulo recto, con el tramo vertical cerca de la columna del hijo.
    const tree: { id: string; s: string; t: string; d: string }[] = [];
    for (const l of data.links) {
      if (l.type === "tema") continue;
      const s = idOf(l.source), t = idOf(l.target);
      const A = at.get(s), B = at.get(t);
      if (!A || !B) continue;
      const cs = col[byId.get(s)!.type], ct = col[byId.get(t)!.type];
      const cm = ct - Math.min(18, (ct - cs) * 0.3);
      const vs = pos.get(s)!, vt = pos.get(t)!;
      const p1 = pt(cm, vs), p2 = pt(cm, vt);
      tree.push({ id: `${s}>${t}`, s, t, d: `M${A.x},${A.y}L${p1.x},${p1.y}L${p2.x},${p2.y}L${B.x},${B.y}` });
    }

    // Temas: semicírculos (aplanados si no caben) entre recuerdos del mismo tema.
    const arcs: { id: string; s: string; t: string; d: string }[] = [];
    for (const l of data.links) {
      if (l.type !== "tema") continue;
      const s = idOf(l.source), t = idOf(l.target);
      const vs = pos.get(s), vt = pos.get(t);
      if (vs === undefined || vt === undefined || !at.has(s) || !at.has(t)) continue;
      const [lo, hi] = vs < vt ? [vs, vt] : [vt, vs];
      const r = (hi - lo) / 2;
      const k = Math.min(r, arcMax);
      const A = pt(rail, lo), B = pt(rail, hi);
      // En vertical el arco sale a la derecha; en horizontal, hacia abajo.
      const sweep = horiz ? 0 : 1;
      arcs.push({ id: `${s}~${t}`, s, t, d: `M${A.x},${A.y}A${horiz ? r : k},${horiz ? k : r} 0 0 ${sweep} ${B.x},${B.y}` });
    }

    const leaves = data.nodes.filter((n) => n.type === "recuerdo" && at.has(n.id));
    return { at, tree, arcs, cols, rail, leaves, pt, labelW: rail - cols[3] - 26 };
  }, [data, off, size, horiz, mini]);

  const nbrs = useMemo(() => {
    const m = new Map<string, Set<string>>();
    for (const l of data.links) {
      const s = idOf(l.source), t = idOf(l.target);
      if (!m.has(s)) m.set(s, new Set());
      if (!m.has(t)) m.set(t, new Set());
      m.get(s)!.add(t);
      m.get(t)!.add(s);
    }
    return m;
  }, [data]);

  const bornAt = useMemo(() => {
    const b = new Map<string, number>();
    for (const n of data.nodes) if (n.born) b.set(n.id, Date.parse(n.born));
    return b;
  }, [data]);
  const alive = (id: string) => until == null || (bornAt.get(id) ?? 0) <= until;

  const focus = hover || pick || null;
  const near = focus ? new Set([focus, ...(nbrs.get(focus) || [])]) : null;
  const on = (id: string) => (lit ? lit.has(id) : near ? near.has(id) : true);
  const hot = (id: string) => id === hover || id === pick || !!lit?.has(id);
  const linkOn = (s: string, t: string) => (lit ? lit.has(s) && lit.has(t) : focus ? s === focus || t === focus : true);
  const dim = !!(lit || focus);

  const tipNode = hover ? data.nodes.find((x) => x.id === hover) : undefined;
  const tipAt = hover && L ? L.at.get(hover) : undefined;
  const tip = tipNode && tipAt && !(labels && tipNode.type === "recuerdo") ? { n: tipNode, p: tipAt } : null;

  const pid = mini ? "eg-grid-mini" : "eg-grid";
  const trunc = (s: string, w: number) => {
    const max = Math.max(8, Math.floor(w / 6.4));
    return s.length > max ? s.slice(0, max - 1).trimEnd() + "…" : s;
  };

  return (
    <div ref={box} className={`eg-canvas${mini ? " eg-canvas--mini" : ""}`}>
      {L && (
        <svg width={size.w} height={size.h} className="eg-svg" onClick={() => onPick(null)} role="img" aria-label="Diagrama de tu memoria">
          <defs>
            <pattern id={pid} width="16" height="16" patternUnits="userSpaceOnUse">
              <circle cx="0.5" cy="0.5" r="0.6" fill="rgba(236,235,233,0.07)" />
            </pattern>
          </defs>
          <rect width={size.w} height={size.h} fill={`url(#${pid})`} />

          {/* Guías de cada columna y sus nombres */}
          {L.cols.map((c, i) => {
            const a = L.pt(c, 0), b = L.pt(c, horiz ? size.w : size.h);
            return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="eg-guide" />;
          })}
          {!horiz && (
            <>
              <line x1={L.rail} y1={0} x2={L.rail} y2={size.h} className="eg-guide" />
              {["tú", "ias", "sesiones", "recuerdos"].map((t, i) => (
                <text key={t} x={L.cols[i]} y={16} className="eg-head" textAnchor={i === 0 ? "start" : "middle"}>{t}</text>
              ))}
              <text x={L.rail} y={16} className="eg-head" textAnchor="middle">temas</text>
            </>
          )}

          {/* Árbol */}
          <g fill="none">
            {L.tree.map((e) => (
              <path
                key={e.id}
                d={e.d}
                className="eg-edge"
                data-on={linkOn(e.s, e.t) ? (dim ? "hot" : "on") : "off"}
                style={{ opacity: alive(e.s) && alive(e.t) ? undefined : 0 }}
              />
            ))}
          </g>

          {/* Temas */}
          <g fill="none">
            {L.arcs.map((e) => (
              <path
                key={e.id}
                d={e.d}
                className="eg-arc"
                data-on={linkOn(e.s, e.t) ? (dim ? "hot" : "on") : "off"}
                style={{ opacity: alive(e.s) && alive(e.t) ? undefined : 0 }}
              />
            ))}
            {L.leaves.map((n) => {
              const q = L.at.get(n.id)!;
              const p = L.pt(L.rail, horiz ? q.x : q.y);
              return <circle key={n.id} cx={p.x} cy={p.y} r={1.3} className="eg-tick" style={{ opacity: alive(n.id) ? (on(n.id) ? 1 : 0.2) : 0 }} />;
            })}
          </g>

          {/* Nodos */}
          {data.nodes.map((n) => {
            const p = L.at.get(n.id);
            if (!p) return null;
            const vis = alive(n.id);
            const o = vis ? (on(n.id) ? 1 : 0.18) : 0;
            const c = hot(n.id) ? (n.type === "ia" ? "#9bb6cb" : "#ecebe9") : colorOf(n);
            const common = {
              className: "eg-node",
              style: { opacity: o, pointerEvents: vis ? undefined : ("none" as const) },
              onMouseEnter: () => setHover(n.id),
              onMouseLeave: () => setHover((h) => (h === n.id ? null : h)),
              onClick: (e: React.MouseEvent) => {
                e.stopPropagation();
                onPick(n);
              },
            };
            if (n.type === "recuerdo") {
              const r = 2.6 + Math.min(1.8, (n.recalls || 0) * 0.35);
              return (
                <g key={n.id} {...common}>
                  <circle cx={p.x} cy={p.y} r={Math.max(r, 7)} fill="transparent" />
                  <circle cx={p.x} cy={p.y} r={r} fill={c} />
                  {labels && (
                    <text x={p.x + 10} y={p.y} dy="0.34em" className="eg-label" data-hot={hot(n.id) || undefined}>
                      {trunc(n.label, L.labelW)}
                    </text>
                  )}
                </g>
              );
            }
            const s = n.type === "yo" ? 9 : n.type === "ia" ? 7 : 5;
            const showLabel = labels || (!mini && n.type === "yo");
            return (
              <g key={n.id} {...common}>
                <rect x={p.x - 9} y={p.y - 9} width={18} height={18} fill="transparent" />
                <rect
                  x={p.x - s / 2}
                  y={p.y - s / 2}
                  width={s}
                  height={s}
                  fill={n.type === "sesion" ? "#121212" : c}
                  stroke={c}
                  strokeWidth={n.type === "sesion" ? 1.2 : 0}
                />
                {showLabel && (
                  <text
                    x={horiz ? p.x : p.x + (n.type === "yo" ? 0 : 8)}
                    y={horiz ? p.y - 11 : p.y - 9}
                    textAnchor={horiz ? "middle" : "start"}
                    className={`eg-label eg-label--${n.type}`}
                    data-hot={hot(n.id) || undefined}
                  >
                    {n.type === "yo" ? "Tú" : n.type === "ia" ? aiName(n.label) : trunc(n.label, horiz ? 130 : L.cols[3] - L.cols[2] - 44)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}
      {tip && (
        <div className="eg-tip eg-tip--float" style={{ left: Math.max(4, Math.min(tip.p.x + 12, size.w - 244)), top: Math.max(4, tip.p.y - 34) }}>
          <i style={{ background: colorOf(tip.n) }} />
          {tip.n.type === "yo" ? "Tú" : tip.n.label}
        </div>
      )}
    </div>
  );
}
