// Acomoda el modelo en columnas, de izquierda a derecha, y arma las líneas.
// Las alturas de cada nodo son fijas (las mismas que en flow.css) para poder centrar
// cada columna sin medir nada.
import type { Edge, Node } from "@xyflow/react";
import { aiName } from "../api";
import { recent, type Kind, type Model } from "./data";

export const W = { src: 228, ses: 248, estela: 232, table: 308, ask: 248 } as const;
export const H = { src: 52, key: 52, ses: 60, more: 36, estela: 172, ask: 76, head: 36, row: 28, foot: 28 } as const;
/** Filas que se ven en cada tabla de recuerdos; el resto va en "+N más". */
export const ROWS = 5;
const GAP = 12;
const COL_GAP = 96;
const X = (() => {
  const xs = [0];
  const ws = [W.src, W.ses, W.estela, W.table, W.ask];
  for (let i = 1; i < ws.length; i++) xs.push(xs[i - 1] + ws[i - 1] + COL_GAP + (i === 4 ? 16 : 0));
  return xs;
})();

export const tableH = (n: number) => H.head + Math.min(n, ROWS) * H.row + (n > ROWS ? H.foot : 0);

export type FlowNode = Node<{ ref: string }>;

type Item = { id: string; type: string; h: number; w: number; gapBefore?: number };

function column(items: Item[], x: number, gap = GAP) {
  const total = items.reduce((s, it, i) => s + it.h + (i ? it.gapBefore ?? gap : 0), 0);
  let y = -total / 2;
  return items.map((it, i) => {
    if (i) y += it.gapBefore ?? gap;
    const n: FlowNode = { id: it.id, type: it.type, position: { x, y }, data: { ref: it.id }, width: it.w, height: it.h, style: { width: it.w, height: it.h } };
    y += it.h;
    return n;
  });
}

export function layout(m: Model, off: Set<Kind>): { nodes: FlowNode[]; edges: Edge[] } {
  const kinds = m.kinds.filter((k) => !off.has(k.kind));
  const cols: FlowNode[][] = [
    column([
      ...m.sources.map((s) => ({ id: s.id, type: "source", h: H.src, w: W.src })),
      ...m.keys.map((k, i) => ({ id: k.id, type: "key", h: H.key, w: W.src, gapBefore: i === 0 && m.sources.length ? 40 : GAP })),
    ], X[0]),
    column([
      ...m.sessions.map((s) => ({ id: s.id, type: "session", h: H.ses, w: W.ses })),
      ...(m.loose.length ? [{ id: "loose", type: "loose", h: H.ses, w: W.ses }] : []),
      ...(m.moreSessions ? [{ id: "more:ses", type: "more", h: H.more, w: W.ses }] : []),
    ], X[1]),
    column([{ id: "estela", type: "estela", h: H.estela, w: W.estela }], X[2]),
    column(kinds.map((k) => ({ id: k.id, type: "table", h: tableH(k.mems.length), w: W.table })), X[3], 20),
    column(m.asks.map((a) => ({ id: a.id, type: "ask", h: H.ask, w: W.ask })), X[4]),
  ];
  const nodes = cols.flat();

  // Rótulos de cada columna, todos a la misma altura, sobre la columna más alta.
  const top = Math.min(...nodes.map((n) => n.position.y)) - 40;
  const labels: [string, number, number, boolean][] = [
    ["Fuentes", X[0], W.src, cols[0].length > 0],
    ["Sesiones", X[1], W.ses, cols[1].length > 0],
    ["Motor", X[2], W.estela, true],
    ["Recuerdos", X[3], W.table, cols[3].length > 0],
    ["Consultas", X[4], W.ask, cols[4].length > 0],
  ];
  for (const [t, x, w, on] of labels) {
    if (on) nodes.push({ id: `lbl:${t}`, type: "label", position: { x, y: top }, data: { ref: t }, width: w, height: 20, style: { width: w, height: 20 }, selectable: false, draggable: false, focusable: false });
  }
  // "Llaves", un rótulo chico entre las IAs y las llaves.
  const firstKey = m.keys[0] && cols[0].find((n) => n.id === m.keys[0].id);
  if (firstKey && m.sources.length) {
    nodes.push({ id: "lbl:Llaves", type: "label", position: { x: X[0], y: firstKey.position.y - 28 }, data: { ref: "Llaves de API" }, width: W.src, height: 20, style: { width: W.src, height: 20 }, selectable: false, draggable: false, focusable: false });
  }

  /* ───────── líneas ───────── */
  const edges: Edge[] = [];
  const visible = new Set(m.sessions.map((s) => s.id));
  const add = (source: string, target: string, live: boolean) => {
    const id = `${source}→${target}`;
    if (edges.some((e) => e.id === id)) return;
    edges.push({ id, source, target, type: "smoothstep", animated: live, data: { live }, pathOptions: { borderRadius: 10, offset: 16 } } as Edge);
  };
  for (const s of m.sessions) {
    add(`src:${aiName(s.source)}`, s.id, recent(s.createdAt));
    add(s.id, "estela", recent(s.createdAt));
  }
  const hidden = m.raw.sessions.filter((s) => !visible.has(s.id));
  if (m.moreSessions) {
    for (const s of hidden) add(`src:${aiName(s.source)}`, "more:ses", false);
    add("more:ses", "estela", hidden.some((s) => recent(s.createdAt)));
  }
  // Recuerdos que llegaron sin sesión (a mano o por la API) pasan por su propio nodo.
  for (const s of m.sources) {
    const loose = s.memories.filter((x) => !x.sessionId || !m.ses.has(x.sessionId));
    if (loose.length) add(s.id, "loose", loose.some((x) => recent(x.updatedAt)));
  }
  if (m.loose.length) add("loose", "estela", m.loose.some((x) => recent(x.updatedAt)));
  for (const k of m.keys) {
    for (const sid of k.sessions.filter((id) => visible.has(id))) add(k.id, sid, recent(m.ses.get(sid)!.createdAt));
    if (k.sessions.some((id) => !visible.has(id)) && m.moreSessions) add(k.id, "more:ses", false);
    // Una llave que guardó recuerdos sueltos; una que solo consulta se ve a la derecha, en Consultas.
    if (!k.sessions.length && k.writes && m.loose.length) add(k.id, "loose", false);
  }
  for (const k of kinds) add("estela", k.id, recent(k.last));
  for (const a of m.asks) {
    const ks = kinds.filter((k) => a.kinds.has(k.kind));
    if (!ks.length) add("estela", a.id, a.events.some((e) => recent(e.at)));
    for (const k of ks) add(k.id, a.id, a.events.some((e) => recent(e.at) && e.hits?.some((h) => h.kind === k.kind)));
  }
  // Solo líneas entre nodos que están en el lienzo.
  const ids = new Set(nodes.map((n) => n.id));
  return { nodes, edges: edges.filter((e) => ids.has(e.source) && ids.has(e.target)) };
}

/** Un nodo solo, al centro, cuando la cuenta todavía no tiene nada. */
export function emptyLayout(): { nodes: FlowNode[]; edges: Edge[] } {
  return { nodes: [{ id: "empty", type: "empty", position: { x: -160, y: -108 }, data: { ref: "empty" }, width: 320, height: 216, style: { width: 320, height: 216 }, draggable: false }], edges: [] };
}
