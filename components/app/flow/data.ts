// Los datos del lienzo: de dónde vienen tus recuerdos (fuentes y sesiones), qué hace
// Estela con ellos y qué IAs los consultan después. Todo sale de la API que ya usa la app.
import { aiName, api, KIND_LABEL, type Memory } from "../api";

export type Kind = Memory["kind"];
export const KINDS = Object.keys(KIND_LABEL) as Kind[];

export type Session = { id: string; title: string; source: string; createdAt: string; memoryIds: string[]; preview: string };
export type ApiKey = { id: string; name: string; prefix: string; createdAt: string; lastUsedAt?: string };
export type Ev = {
  id: string;
  at: string;
  type: string;
  via: string;
  text: string;
  ref?: string;
  n?: number;
  ms?: number;
  hits?: { id: string; text: string; kind: Kind }[];
};
export type Raw = { sessions: Session[]; memories: Memory[]; events: Ev[]; keys: ApiKey[] };

export async function loadRaw(): Promise<Raw> {
  const [s, m, a, k] = await Promise.all([
    api<{ sessions: Session[] }>("/api/v1/sessions"),
    api<{ memories: Memory[] }>("/api/v1/memories"),
    api<{ events: Ev[] }>(`/api/v1/activity?limit=400&tz=${new Date().getTimezoneOffset()}`),
    api<{ keys: ApiKey[] }>("/api/v1/keys"),
  ]);
  return { sessions: s.sessions, memories: m.memories, events: a.events, keys: k.keys };
}

/* ───────────────────────── modelo ───────────────────────── */

export type SourceInfo = { id: string; name: string; sessions: Session[]; memories: Memory[]; last?: string };
export type KeyInfo = { id: string; key: ApiKey; sessions: string[]; writes: number; asks: number };
export type KindInfo = { id: string; kind: Kind; mems: Memory[]; last?: string };
export type AskInfo = { id: string; via: string; name: string; events: Ev[]; kinds: Set<Kind>; memIds: Set<string>; key?: ApiKey };
export type Model = {
  raw: Raw;
  empty: boolean;
  sources: SourceInfo[];
  keys: KeyInfo[];
  sessions: Session[];
  moreSessions: number;
  /** Recuerdos que llegaron sin sesión: escritos a mano o guardados sueltos por la API. */
  loose: Memory[];
  engine: { saved: number; repeated: number; corrected: number; recalls: number };
  kinds: KindInfo[];
  asks: AskInfo[];
  mem: Map<string, Memory>;
  ses: Map<string, Session>;
};

/** Cuántas sesiones se dibujan; el resto va en un nodo "+N sesiones". */
export const MAX_SESSIONS = 10;
const DAY = 864e5;
export const recent = (iso?: string) => !!iso && Date.now() - Date.parse(iso) < DAY;
const newest = (a?: string, b?: string) => (!a ? b : !b ? a : a > b ? a : b);

/** "Web" es la persona desde la app; lo demás es el nombre de una llave. */
export const viaName = (via: string) => (via === "Web" ? "Tú, desde la app" : via);

export function buildModel(raw: Raw): Model {
  const mem = new Map(raw.memories.map((m) => [m.id, m]));
  const ses = new Map(raw.sessions.map((s) => [s.id, s]));
  const keyByName = new Map(raw.keys.map((k) => [k.name, k]));

  // Fuentes: cada IA (o "Escrito a mano") que dejó sesiones o recuerdos.
  const src = new Map<string, SourceInfo>();
  const srcOf = (name: string) => {
    const label = aiName(name);
    let s = src.get(label);
    if (!s) src.set(label, (s = { id: `src:${label}`, name: label, sessions: [], memories: [] }));
    return s;
  };
  for (const s of raw.sessions) {
    const x = srcOf(s.source);
    x.sessions.push(s);
    x.last = newest(x.last, s.createdAt);
  }
  for (const m of raw.memories) {
    const x = srcOf(m.source);
    x.memories.push(m);
    x.last = newest(x.last, m.updatedAt);
  }
  const sources = [...src.values()].sort((a, b) => b.sessions.length - a.sessions.length || b.memories.length - a.memories.length || a.name.localeCompare(b.name));

  // Llaves: qué sesiones guardó cada una (por los eventos) y cuánto consultó.
  const keys: KeyInfo[] = raw.keys.map((k) => {
    const mine = raw.events.filter((e) => e.via === k.name);
    return {
      id: `key:${k.id}`,
      key: k,
      sessions: mine.filter((e) => e.type === "sesion" && e.ref && ses.has(e.ref)).map((e) => e.ref!),
      writes: mine.filter((e) => e.type === "nuevo" || e.type === "corregido").length,
      asks: mine.filter((e) => e.type === "consulta").length,
    };
  });

  // Sesiones: las más nuevas, ordenadas por fuente para que las líneas no se crucen.
  const order = new Map(sources.map((s, i) => [s.name, i]));
  const newestFirst = [...raw.sessions].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const sessions = newestFirst
    .slice(0, MAX_SESSIONS)
    .sort((a, b) => (order.get(aiName(a.source)) ?? 0) - (order.get(aiName(b.source)) ?? 0) || b.createdAt.localeCompare(a.createdAt));

  // Lo que hizo Estela: guardados, repetidos (una sesión dijo algo que ya sabía) y corregidos.
  let repeated = 0;
  for (const s of raw.sessions) for (const id of s.memoryIds) if (mem.get(id) && mem.get(id)!.sessionId !== s.id) repeated++;
  const asksEv = raw.events.filter((e) => e.type === "consulta");
  const engine = {
    saved: raw.memories.length,
    repeated,
    corrected: raw.memories.filter((m) => m.history.length).length,
    recalls: asksEv.length,
  };

  const kinds: KindInfo[] = KINDS.map((k) => {
    const mems = raw.memories.filter((m) => m.kind === k).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return { id: `kind:${k}`, kind: k, mems, last: mems[0]?.updatedAt };
  }).filter((k) => k.mems.length);

  // Consultas: agrupadas por quién preguntó (la llave, o tú desde la app).
  const ask = new Map<string, AskInfo>();
  for (const e of asksEv) {
    let a = ask.get(e.via);
    if (!a) ask.set(e.via, (a = { id: `ask:${e.via}`, via: e.via, name: viaName(e.via), events: [], kinds: new Set(), memIds: new Set(), key: keyByName.get(e.via) }));
    a.events.push(e);
    for (const h of e.hits || []) {
      if (!mem.has(h.id)) continue;
      a.kinds.add(h.kind);
      a.memIds.add(h.id);
    }
  }
  const asks = [...ask.values()].sort((a, b) => (a.via === "Web" ? 1 : 0) - (b.via === "Web" ? 1 : 0) || b.events.length - a.events.length);

  return {
    raw,
    empty: !raw.sessions.length && !raw.memories.length && !raw.keys.length,
    sources,
    keys,
    sessions,
    moreSessions: Math.max(0, raw.sessions.length - sessions.length),
    loose: raw.memories.filter((x) => !x.sessionId || !ses.has(x.sessionId)),
    engine,
    kinds,
    asks,
    mem,
    ses,
  };
}

/* ─────────────── qué está unido a qué (para encender un camino) ─────────────── */

export type Pick = { type: "node"; id: string } | { type: "mem"; id: string };
export type Lit = { nodes: Set<string>; rows: Set<string> };

export function related(m: Model, p: Pick): Lit {
  const nodes = new Set<string>([p.id]);
  const rows = new Set<string>();
  const visible = new Set(m.sessions.map((s) => s.id));
  const sesNode = (id?: string) => (id && m.ses.has(id) ? (visible.has(id) ? id : m.moreSessions ? "more:ses" : null) : null);
  const keyFor = (via: string) => m.keys.find((k) => k.key.name === via)?.id;
  const addMem = (id: string) => {
    const x = m.mem.get(id);
    if (!x) return;
    rows.add(id);
    nodes.add(`kind:${x.kind}`);
  };
  const asksOf = (ids: Set<string>) => {
    for (const a of m.asks) if ([...a.memIds].some((id) => ids.has(id))) nodes.add(a.id);
  };
  const withEngine = () => nodes.add("estela");

  if (p.type === "mem") {
    const x = m.mem.get(p.id);
    if (!x) return { nodes, rows };
    nodes.delete(p.id);
    addMem(x.id);
    nodes.add(`src:${aiName(x.source)}`);
    const sn = sesNode(x.sessionId);
    if (sn) nodes.add(sn);
    else nodes.add("loose");
    for (const s of m.raw.sessions) if (s.memoryIds.includes(x.id)) {
      const n = sesNode(s.id);
      if (n) nodes.add(n);
    }
    withEngine();
    asksOf(new Set([x.id]));
    return { nodes, rows };
  }

  const id = p.id;
  if (id === "estela") {
    for (const n of [...m.sources.map((s) => s.id), ...m.keys.map((k) => k.id), ...m.sessions.map((s) => s.id), ...m.kinds.map((k) => k.id), ...m.asks.map((a) => a.id), "more:ses", "loose"]) nodes.add(n);
    return { nodes, rows };
  }
  if (id.startsWith("src:")) {
    const s = m.sources.find((x) => x.id === id);
    if (!s) return { nodes, rows };
    for (const x of s.sessions) {
      const n = sesNode(x.id);
      if (n) nodes.add(n);
    }
    const ids = new Set(s.memories.map((x) => x.id));
    for (const x of ids) addMem(x);
    if (m.loose.some((x) => ids.has(x.id))) nodes.add("loose");
    withEngine();
    asksOf(ids);
  } else if (id === "loose") {
    const ids = new Set(m.loose.map((x) => x.id));
    for (const x of m.loose) {
      addMem(x.id);
      nodes.add(`src:${aiName(x.source)}`);
    }
    for (const k of m.keys) if (k.writes && !k.sessions.length) nodes.add(k.id);
    withEngine();
    asksOf(ids);
  } else if (id.startsWith("key:")) {
    const k = m.keys.find((x) => x.id === id);
    if (!k) return { nodes, rows };
    const ids = new Set<string>();
    for (const sid of k.sessions) {
      const n = sesNode(sid);
      if (n) nodes.add(n);
      for (const x of m.ses.get(sid)?.memoryIds || []) ids.add(x);
    }
    const a = m.asks.find((x) => x.via === k.key.name);
    if (a) {
      nodes.add(a.id);
      for (const x of a.memIds) ids.add(x);
    }
    for (const x of ids) addMem(x);
    if (k.writes && !k.sessions.length) nodes.add("loose");
    if (ids.size || k.writes) withEngine();
  } else if (id.startsWith("ses_") || id === "more:ses") {
    const list = id === "more:ses" ? m.raw.sessions.filter((s) => !visible.has(s.id)) : [m.ses.get(id)!].filter(Boolean);
    const ids = new Set<string>();
    for (const s of list) {
      nodes.add(`src:${aiName(s.source)}`);
      for (const k of m.keys) if (k.sessions.includes(s.id)) nodes.add(k.id);
      for (const x of s.memoryIds) ids.add(x);
    }
    for (const x of ids) addMem(x);
    withEngine();
    asksOf(ids);
  } else if (id.startsWith("kind:")) {
    const k = m.kinds.find((x) => x.id === id);
    if (!k) return { nodes, rows };
    const ids = new Set(k.mems.map((x) => x.id));
    for (const x of k.mems) {
      nodes.add(`src:${aiName(x.source)}`);
      const n = sesNode(x.sessionId);
      if (n) nodes.add(n);
    }
    for (const s of m.raw.sessions) if (s.memoryIds.some((x) => ids.has(x))) {
      const n = sesNode(s.id);
      if (n) nodes.add(n);
    }
    withEngine();
    for (const a of m.asks) if (a.kinds.has(k.kind)) nodes.add(a.id);
  } else if (id.startsWith("ask:")) {
    const a = m.asks.find((x) => x.id === id);
    if (!a) return { nodes, rows };
    for (const x of a.memIds) addMem(x);
    const k = keyFor(a.via);
    if (k) nodes.add(k);
    withEngine();
  }
  return { nodes, rows };
}

/* ───────────────────────── buscar ───────────────────────── */

export const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** Lo que coincide con la búsqueda; `count` cuenta cosas, no tablas encendidas por sus filas. */
export function search(m: Model, q: string): (Lit & { count: number }) | null {
  const t = fold(q.trim());
  if (t.length < 2) return null;
  const has = (s?: string) => !!s && fold(s).includes(t);
  const nodes = new Set<string>();
  const rows = new Set<string>();
  let tables = 0;
  for (const s of m.sources) if (has(s.name)) nodes.add(s.id);
  for (const k of m.keys) if (has(k.key.name) || has(k.key.prefix)) nodes.add(k.id);
  for (const s of m.sessions) if (has(s.title) || has(s.source)) nodes.add(s.id);
  for (const k of m.kinds) {
    if (has(KIND_LABEL[k.kind])) {
      nodes.add(k.id);
      tables++;
    }
    for (const x of k.mems) if (has(x.text)) {
      rows.add(x.id);
      nodes.add(k.id);
    }
  }
  for (const a of m.asks) if (has(a.name) || a.events.some((e) => has(e.text))) nodes.add(a.id);
  if (has("estela")) nodes.add("estela");
  if ("sin sesion".includes(t) && m.loose.length) nodes.add("loose");
  const kindNodes = [...nodes].filter((id) => id.startsWith("kind:")).length;
  return { nodes, rows, count: nodes.size - kindNodes + tables + rows.size };
}
