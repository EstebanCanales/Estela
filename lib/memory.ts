// El núcleo de Estela: de una sesión saca recuerdos, los ordena sin duplicar
// y los devuelve cuando otra IA pregunta.
import { read, write, id, now, log, type Memory, type Session } from "./store";

export type Kind = Memory["kind"];
export type Fact = { text: string; kind: Kind; corrects?: boolean };

/* ───────────────────────── texto ───────────────────────── */

const STOP = new Set(
  (
    "a al algo soy eres somos todo toda todos todas algun alguna ante asi aun cada como con contra cual cuando de del desde dos el ella ellos en entre era es esa ese eso esta este esto fue ha hay hace la las le les lo los mas me mi mis mucho muy nada ni no nos o otra otro para pero poco por porque que se sea ser si sin sobre su sus tambien tan te tengo tiene todo tu tus un una uno unos y ya yo " +
    "about an and are as at be but by for from has have i im in is it its me my not of on or our so that the their them there this to us was we were what when which who will with you your"
  ).split(" ")
);

export function norm(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/** Raíz muy simple: quita plurales y algunas terminaciones comunes. */
function stem(w: string) {
  if (w.length > 6) w = w.replace(/(amente|mente|aciones|acion|ciones|cion|idades|idad|ismos|ismo)$/, "");
  if (w.length > 4) w = w.replace(/(es|s)$/, "");
  return w;
}

export function tokens(s: string): string[] {
  return norm(s)
    .split(/[^a-z0-9ñ+#.]+/)
    .map((w) => w.replace(/^\.+|\.+$/g, ""))
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map(stem);
}

/* ─────────────────── sacar recuerdos de una sesión ─────────────────── */

const RULES: [Kind, RegExp][] = [
  ["decision", /\b(decidi|decidimos|usamos|ya no usamos|ahora usamos|we use|we now use|vamos a usar|usaremos|elegimos|nos quedamos con|vamos con|we decided|we('| wi)ll use|let'?s use|going with)\b/],
  ["preferencia", /\b(prefiero|me gustan?|no me gustan?|me encantan?|odio|siempre|nunca|i prefer|i like|i love|i hate|i always|i never|i don'?t like)\b/],
  ["proyecto", /\b(queremos lanzar|vamos a lanzar|lanzamos|vamos a empezar con|empezamos con|la beta|el lanzamiento|we'?re launching|we want to launch|estoy trabajando en|trabajo en|mi proyecto|estamos (haciendo|construyendo|armando)|estoy (haciendo|construyendo|armando)|i'?m working on|i'?m building|we'?re building|our project|my project)\b/],
  ["persona", /\b(mi (jef[ae]|soci[oa]|novi[oa]|espos[oa]|herman[oa]|mama|papa|amig[oa]|equipo|cliente)|my (boss|partner|wife|husband|brother|sister|friend|team|client))\b/],
  ["dato", /\b(soy|vivo en|me llamo|trabajo como|uso|tengo|mi |i am|i'?m a|i live|my name|i work as|i use|my )\b/],
];
const CORRECTION = /\b(ya no|ahora|cambie|cambiamos|en realidad|mejor dicho|no es|actually|now|anymore|no longer|changed)\b/;
const SPEAKER = /^\s*(usuario|user|yo|human|humano|cliente)\s*:/i;
const OTHER = /^\s*(asistente|assistant|claude|chatgpt|gpt|ia|ai|bot|gemini|cursor)\s*:/i;

/** Sin llave de IA: reglas. Toma lo que dijo la persona, no la IA. */
export function extractLocal(text: string): Fact[] {
  const lines = text.split(/\n+/);
  const marked = lines.some((l) => SPEAKER.test(l) || OTHER.test(l));
  let mine = !marked;
  const said: string[] = [];
  for (const line of lines) {
    if (SPEAKER.test(line)) mine = true;
    else if (OTHER.test(line)) mine = false;
    if (mine) said.push(line.replace(SPEAKER, ""));
  }
  const out: Fact[] = [];
  const seen = new Set<string>();
  for (const raw of said.join("\n").split(/(?<=[.!?])\s+|\n+/)) {
    let s = raw.trim().replace(/^(hola|bueno|ok|okay|entonces|pues|y|so|well)[,\s]+/i, "");
    if (s.length < 12 || s.length > 260 || s.endsWith("?")) continue;
    const n = norm(s);
    const rule = RULES.find(([, re]) => re.test(n));
    if (!rule) continue;
    s = s.charAt(0).toUpperCase() + s.slice(1).replace(/[\s,;:]+$/, "");
    const key = tokens(s).join(" ");
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push({ text: s.replace(/[.!]+$/, ""), kind: rule[0], corrects: CORRECTION.test(n) });
  }
  return out.slice(0, 15);
}

const KINDS: Kind[] = ["dato", "preferencia", "decision", "proyecto", "persona"];

/** Con ANTHROPIC_API_KEY: Claude saca los recuerdos en frases limpias. */
async function extractWithClaude(text: string): Promise<Fact[] | null> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  const prompt = `Lee esta sesión entre una persona y una IA. Saca solo lo que vale la pena recordar de la persona a largo plazo: datos, preferencias, decisiones, proyectos y personas de su vida. Nada pasajero, nada que haya dicho la IA.
Escribe cada recuerdo en tercera persona, corto y en el idioma de la sesión (por ejemplo "Prefiere TypeScript sobre JavaScript").
Si la persona corrige algo que antes era cierto, marca "corrects": true.
Responde solo con JSON: [{"text": "...", "kind": "dato|preferencia|decision|proyecto|persona", "corrects": false}]. Máximo 12.

<sesion>
${text.slice(0, 24000)}
</sesion>`;
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: process.env.ESTELA_MODEL || "claude-haiku-5-5",
        max_tokens: 1500,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    if (!r.ok) return null;
    const data = await r.json();
    const out = (data.content || []).map((c: any) => c.text || "").join("");
    const json = out.slice(out.indexOf("["), out.lastIndexOf("]") + 1);
    const arr = JSON.parse(json) as Fact[];
    return arr
      .filter((f) => typeof f?.text === "string" && f.text.trim())
      .map((f) => ({ text: f.text.trim().slice(0, 280), kind: KINDS.includes(f.kind) ? f.kind : "dato", corrects: !!f.corrects }))
      .slice(0, 12);
  } catch {
    return null;
  }
}

export async function extract(text: string): Promise<{ facts: Fact[]; by: "claude" | "reglas" }> {
  const ai = await extractWithClaude(text);
  return ai ? { facts: ai, by: "claude" } : { facts: extractLocal(text), by: "reglas" };
}

/* ───────────────── guardar sin duplicar, corrigiendo ───────────────── */

function similarity(a: string[], b: string[]) {
  const A = new Set(a), B = new Set(b);
  if (!A.size || !B.size) return { jaccard: 0, overlap: 0, shared: 0 };
  let shared = 0;
  for (const t of A) if (B.has(t)) shared++;
  return { jaccard: shared / (A.size + B.size - shared), overlap: shared / Math.min(A.size, B.size), shared };
}

export type Outcome = { memory: Memory; action: "nuevo" | "corregido" | "repetido"; previous?: string };

/**
 * Regla de Estela:
 * - casi igual a uno que ya existe → se cuenta como repetido y se refresca la fecha;
 * - del mismo tipo y con mucho en común (o la persona dice "ya no", "ahora"…) → corrige
 *   al viejo y guarda la versión anterior en su historial;
 * - si no, es un recuerdo nuevo.
 */
function correct(m: Memory, f: Fact, source: string, sessionId: string | undefined, at: string): Outcome {
  const previous = m.text;
  m.history.unshift({ text: previous, at: m.updatedAt, source: m.source });
  m.text = f.text;
  m.source = source;
  m.sessionId = sessionId;
  m.updatedAt = at;
  return { memory: m, action: "corregido", previous };
}

export function upsert(memories: Memory[], userId: string, f: Fact, source: string, sessionId?: string): Outcome {
  const t = tokens(f.text);
  const at = now();
  let best: { m: Memory; jaccard: number; overlap: number; shared: number } | null = null;
  for (const m of memories) {
    if (m.userId !== userId) continue;
    const s = similarity(t, tokens(m.text));
    if (!best || s.jaccard > best.jaccard || (s.jaccard === best.jaccard && s.overlap > best.overlap)) best = { m, ...s };
  }
  if (best && best.jaccard >= 0.75) {
    best.m.updatedAt = at;
    return { memory: best.m, action: "repetido" };
  }
  // Algo que ya se corrigió antes no vuelve: se queda la versión nueva.
  for (const m of memories) {
    if (m.userId === userId && m.history.some((h) => similarity(t, tokens(h.text)).jaccard >= 0.75)) {
      return { memory: m, action: "repetido" };
    }
  }
  const short = t.length <= 9;
  if (best && best.m.kind === f.kind && short && best.overlap >= 0.6 && best.shared >= 2) {
    return correct(best.m, f, source, sessionId, at);
  }
  // "Ya no…", "ahora…": corrige al recuerdo del mismo tipo con el que más comparte.
  if (f.corrects) {
    let target: Memory | null = null, most = 0;
    for (const m of memories) {
      if (m.userId !== userId || m.kind !== f.kind) continue;
      const s = similarity(t, tokens(m.text)).shared;
      if (s > most) { most = s; target = m; }
    }
    if (target) return correct(target, f, source, sessionId, at);
  }
  const m: Memory = { id: id("mem"), userId, text: f.text, kind: f.kind, source, sessionId, createdAt: at, updatedAt: at, history: [], recalls: 0 };
  memories.push(m);
  return { memory: m, action: "nuevo" };
}

const cut = (t: string, n = 90) => (t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t);

function logOutcomes(db: Parameters<Parameters<typeof write>[0]>[0], userId: string, outs: Outcome[], via: string) {
  for (const o of outs) {
    if (o.action === "repetido") continue;
    log(db, { userId, type: o.action, via, text: cut(o.memory.text), ref: o.memory.id });
  }
}

export async function remember(userId: string, facts: Fact[], source: string, sessionId?: string, via = "Web") {
  return write((db) => {
    const outs = facts.map((f) => upsert(db.memories, userId, f, source, sessionId));
    logOutcomes(db, userId, outs, via);
    return outs;
  });
}

export async function ingestSession(userId: string, input: { title?: string; source?: string; text: string }, via = "Web") {
  const text = input.text.trim().slice(0, 60000);
  const source = (input.source || "Manual").slice(0, 40);
  const t0 = performance.now();
  const { facts, by } = await extract(text);
  return write((db) => {
    const s: Session = {
      id: id("ses"),
      userId,
      title: (input.title || text.split("\n").find((l) => l.trim())?.replace(SPEAKER, "") || "Sesión").trim().slice(0, 80),
      source,
      text,
      createdAt: now(),
      memoryIds: [],
    };
    const outcomes = facts.map((f) => upsert(db.memories, userId, f, source, s.id));
    s.memoryIds = [...new Set(outcomes.map((o) => o.memory.id))];
    db.sessions.push(s);
    const fresh = outcomes.filter((o) => o.action !== "repetido").length;
    log(db, { userId, type: "sesion", via, text: s.title, ref: s.id, n: fresh, ms: Math.max(1, Math.round(performance.now() - t0)) });
    logOutcomes(db, userId, outcomes, via);
    return { session: s, by, outcomes };
  });
}

/* ───────────────────────── recordar ───────────────────────── */

export type Hit = { memory: Memory; score: number };

// Palabras que suelen ir juntas. Así "¿qué base de datos usa?" encuentra "Postgres"
// aunque no compartan ni una palabra. Con embeddings esto sale solo; aquí es a mano.
const RELATED: [string[], string[]][] = [
  [["base", "dato", "database", "db", "sql"], ["postgr", "postgresql", "mongodb", "mysql", "sqlite", "prisma", "supabase", "redis", "dato"]],
  [["lenguaje", "language", "codigo", "programa"], ["typescript", "javascript", "python", "rust", "java", "go"]],
  [["pago", "cobrar", "cobro", "payment", "pay", "factura"], ["stripe", "paypal", "cobrar", "pago"]],
  [["respuesta", "responder", "tono", "escribir", "answer", "reply"], ["respuesta", "corta", "larga", "relleno", "directo"]],
  [["equipo", "socio", "socia", "quien", "trabaja", "team", "who"], ["socia", "socio", "jefe", "jefa", "equipo", "cliente"]],
  [["framework", "stack", "tecnologia", "herramienta", "tool"], ["next.j", "react", "vue", "prisma", "pnpm", "npm", "stripe", "typescript"]],
  [["vive", "pais", "donde", "ciudad", "live", "where"], ["vivo", "costa", "rica", "ciudad", "jose"]],
  [["gestor", "paquete", "package", "manager", "instala", "dependencia"], ["pnpm", "npm", "yarn", "bun"]],
  [["sale", "lanza", "lanzamiento", "cuando", "fecha", "launch", "release"], ["lanzar", "beta", "enero", "febrero", "lanzamiento"]],
  [["cuanto", "cuantas", "cuantos", "barberia", "cliente"], ["barberia", "tres", "beta"]],
  [["reunion", "llamada", "horario", "hora", "meeting"], ["reunion", "manana", "tarde", "diez"]],
  [["git", "main", "deploy", "rama", "branch", "subir"], ["main", "pull", "request", "rama"]],
  [["trabajo", "proyecto", "haciendo", "building", "working"], ["proyecto", "trabajando", "app", "construyendo"]],
  [["quien", "nombre", "llama", "who", "name"], ["llamo", "nombre", "desarrollador", "trabajo"]],
];

function expand(q: string[]) {
  const w = new Map(q.map((t) => [t, 1]));
  for (const [when, add] of RELATED) if (when.some((x) => w.get(x) === 1)) for (const a of add) if (!w.has(a)) w.set(a, 0.6);
  return w;
}

/** Búsqueda por palabras (BM25), palabras relacionadas y un empujón a lo reciente. */
export function rank(memories: Memory[], query: string, limit = 8): Hit[] {
  const weights = expand([...new Set(tokens(query))]);
  const q = [...weights.keys()];
  if (!q.length) return [];
  const docs = memories.map((m) => ({ m, t: tokens(m.text) }));
  const N = docs.length;
  const avg = docs.reduce((s, d) => s + d.t.length, 0) / Math.max(N, 1);
  const df = new Map<string, number>();
  for (const d of docs) for (const w of new Set(d.t)) df.set(w, (df.get(w) || 0) + 1);
  const k1 = 1.2, b = 0.75;
  const today = Date.now();
  const hits: Hit[] = [];
  for (const d of docs) {
    let s = 0;
    for (const w of q) {
      const tf = d.t.filter((x) => x === w || (w.length > 4 && x.startsWith(w))).length;
      if (!tf) continue;
      const n = df.get(w) || 1;
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      s += weights.get(w)! * idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * d.t.length) / (avg || 1))));
    }
    if (s <= 0) continue;
    const days = (today - Date.parse(d.m.updatedAt)) / 864e5;
    s *= 1 + 0.35 * Math.pow(0.5, days / 30);
    hits.push({ memory: d.m, score: Math.round(s * 100) / 100 });
  }
  hits.sort((a, b) => b.score - a.score);
  const top = hits[0]?.score || 0;
  return hits.filter((h) => h.score >= top * 0.25).slice(0, limit);
}

/** Lo que recibiría tu IA. `peek` mira sin contar la consulta (para buscar desde la app). */
export async function recall(userId: string, query: string, limit = 8, via = "Web", peek = false) {
  if (peek) return read((db) => rank(db.memories.filter((m) => m.userId === userId), query, limit));
  const t0 = performance.now();
  return write((db) => {
    const hits = rank(db.memories.filter((m) => m.userId === userId), query, limit);
    for (const h of hits) h.memory.recalls++;
    log(db, { userId, type: "consulta", via, text: cut(query, 120), n: hits.length, hits: hits.slice(0, 6).map((h) => h.memory.id), ms: Math.max(1, Math.round(performance.now() - t0)) });
    return hits;
  });
}

export async function listMemories(userId: string) {
  return read((db) => db.memories.filter((m) => m.userId === userId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
}

export async function forget(userId: string, memoryId: string, via = "Web") {
  return write((db) => {
    const i = db.memories.findIndex((m) => m.id === memoryId && m.userId === userId);
    if (i < 0) return false;
    const [m] = db.memories.splice(i, 1);
    for (const s of db.sessions) s.memoryIds = s.memoryIds.filter((x) => x !== memoryId);
    log(db, { userId, type: "olvidado", via, text: cut(m.text) });
    return true;
  });
}

export async function editMemory(userId: string, memoryId: string, text: string, via = "Web") {
  return write((db) => {
    const m = db.memories.find((x) => x.id === memoryId && x.userId === userId);
    if (!m) return null;
    m.history.unshift({ text: m.text, at: m.updatedAt, source: m.source });
    m.text = text.trim().slice(0, 280);
    m.source = "Corregido a mano";
    m.updatedAt = now();
    log(db, { userId, type: "editado", via, text: cut(m.text), ref: m.id });
    return m;
  });
}

/** Cifras para el resumen de la app. */
export async function stats(userId: string) {
  return read((db) => {
    const mem = db.memories.filter((m) => m.userId === userId);
    const ev = db.events.filter((e) => e.userId === userId);
    const byKind: Record<string, number> = {};
    for (const m of mem) byKind[m.kind] = (byKind[m.kind] || 0) + 1;
    const vias = [...new Set(ev.filter((e) => e.via !== "Web").map((e) => e.via))];
    return {
      memories: mem.length,
      sessions: db.sessions.filter((s) => s.userId === userId).length,
      recalls: ev.filter((e) => e.type === "consulta").length,
      corrected: mem.filter((m) => m.history.length).length,
      keys: db.keys.filter((k) => k.userId === userId).length,
      connected: vias.length,
      byKind,
    };
  });
}

/** Borra todo lo que Estela sabe de ti. La cuenta y las llaves se quedan. */
export async function wipe(userId: string) {
  return write((db) => {
    const n = db.memories.filter((m) => m.userId === userId).length;
    db.memories = db.memories.filter((m) => m.userId !== userId);
    db.sessions = db.sessions.filter((s) => s.userId !== userId);
    db.events = db.events.filter((e) => e.userId !== userId);
    log(db, { userId, type: "borrado", via: "Web", text: `Borraste ${n} recuerdos y todas tus sesiones` });
    return n;
  });
}
