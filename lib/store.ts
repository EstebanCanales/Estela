// Estela guarda todo en un solo archivo JSON (data/estela.json).
// Es a propósito: corre en cualquier compu con `npm run dev`, sin instalar
// una base de datos. Para producción esto se cambia por Postgres.
import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export type User = {
  id: string;
  email: string;
  name: string;
  passHash: string;
  createdAt: string;
  /** Sube cada vez que la persona cierra sesión: las cookies con una versión vieja dejan de valer. */
  sessionVersion?: number;
};
export type ApiKey = { id: string; userId: string; name: string; prefix: string; hash: string; createdAt: string; lastUsedAt?: string };
export type MemoryAction = "nuevo" | "corregido" | "repetido";
export type Session = {
  id: string;
  userId: string;
  title: string;
  source: string;
  text: string;
  createdAt: string;
  memoryIds: string[];
  /** Qué hizo esta sesión con cada recuerdo. Las sesiones viejas no lo tienen. */
  actions?: Record<string, MemoryAction>;
};
export type Memory = {
  id: string;
  userId: string;
  text: string;
  kind: "dato" | "preferencia" | "decision" | "proyecto" | "persona";
  source: string;
  sessionId?: string;
  createdAt: string;
  updatedAt: string;
  /** La última vez que una sesión lo repitió sin cambiarlo. */
  seenAt?: string;
  /** Versiones anteriores, cuando un dato nuevo corrige a uno viejo. */
  history: { text: string; at: string; source: string; sessionId?: string }[];
  recalls: number;
};
/** Lo que pasó en tu memoria: quién guardó, consultó, corrigió u olvidó algo, y por dónde. */
export type Event = {
  id: string;
  userId: string;
  at: string;
  type: "sesion" | "nuevo" | "corregido" | "editado" | "olvidado" | "consulta" | "llave" | "borrado";
  /** Por dónde llegó: "Web" o el nombre de la llave que se usó. */
  via: string;
  text: string;
  ref?: string;
  n?: number;
  /** Consultas: los recuerdos que devolvió, en orden. */
  hits?: string[];
  /** Cuánto tardó, en ms. */
  ms?: number;
};
type Db = { secret: string; users: User[]; keys: ApiKey[]; sessions: Session[]; memories: Memory[]; events: Event[] };

// En Vercel el disco es de solo lectura salvo /tmp, y no dura: cada instancia
// arranca con la demo (lib/demo-data.json) y lo que cambies ahí se pierde.
const ON_VERCEL = !!process.env.VERCEL;
const FILE =
  process.env.ESTELA_DATA || (ON_VERCEL ? "/tmp/estela.json" : path.join(process.cwd(), "data", "estela.json"));
let cache: Db | null = null;
let loading: Promise<Db> | null = null;
let queue: Promise<unknown> = Promise.resolve();

/** Carga la base una sola vez, aunque la pidan varios a la vez (si no, el primer arranque
 *  podría crear dos bases con secretos distintos). */
function load(): Promise<Db> {
  if (cache) return Promise.resolve(cache);
  if (!loading) {
    loading = (async () => {
      let db: Db;
      try {
        db = JSON.parse(await fs.readFile(FILE, "utf8")) as Db;
        db.events ||= [];
      } catch (e: any) {
        if (e?.code !== "ENOENT") throw e;
        const fresh = { secret: crypto.randomBytes(32).toString("hex"), users: [], keys: [], sessions: [], memories: [], events: [] };
        db = ON_VERCEL || process.env.ESTELA_DEMO_SEED === "1"
          ? { ...fresh, ...((await import("./demo-data.json")).default as unknown as Omit<Db, "secret">) }
          : fresh;
        await save(db);
      }
      cache = db;
      return db;
    })().finally(() => {
      loading = null;
    });
  }
  return loading;
}

async function save(db: Db) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  const tmp = `${FILE}.${process.pid}.${crypto.randomBytes(6).toString("hex")}.tmp`;
  try {
    await fs.writeFile(tmp, JSON.stringify(db, null, 2));
    await fs.rename(tmp, FILE);
  } catch (e) {
    await fs.rm(tmp, { force: true }).catch(() => {});
    throw e;
  }
}

/** Lee la base. No la cambies: para cambiarla usa `write`. */
export async function read<T>(fn: (db: Db) => T): Promise<T> {
  await queue;
  return fn(await load());
}

/** Cambia la base y la guarda. Las escrituras van en fila, una a la vez.
 *  Si algo falla (el cambio o el guardado), se descarta lo que quedó en memoria y la
 *  próxima lectura vuelve a cargar lo que hay en el disco. */
export function write<T>(fn: (db: Db) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const db = await load();
    try {
      const out = await fn(db);
      await save(db);
      return out;
    } catch (e) {
      if (cache === db) cache = null;
      throw e;
    }
  });
  queue = run.catch(() => {});
  return run;
}

export const id = (p: string) => `${p}_${crypto.randomBytes(9).toString("base64url")}`;
export const now = () => new Date().toISOString();

/** Cuántos eventos se guardan por persona. Es por persona para que nadie borre lo de otro. */
export const EVENTS_PER_USER = 4000;

/** Anota algo en la actividad. Se queda con lo último de cada persona, para que el archivo no crezca sin fin. */
export function log(db: Db, e: Omit<Event, "id" | "at"> & { at?: string }) {
  db.events.push({ id: id("evt"), at: e.at || now(), ...e });
  let mine = 0;
  for (const x of db.events) if (x.userId === e.userId) mine++;
  if (mine <= EVENTS_PER_USER) return;
  // Quita los más viejos de esta persona y deja intactos los de los demás.
  let extra = mine - EVENTS_PER_USER;
  db.events = db.events.filter((x) => !(x.userId === e.userId && extra-- > 0));
}
