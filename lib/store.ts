// Estela guarda todo en un solo archivo JSON (data/estela.json).
// Es a propósito: corre en cualquier compu con `npm run dev`, sin instalar
// una base de datos. Para producción esto se cambia por Postgres.
import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export type User = { id: string; email: string; name: string; passHash: string; createdAt: string };
export type ApiKey = { id: string; userId: string; name: string; prefix: string; hash: string; createdAt: string; lastUsedAt?: string };
export type Session = { id: string; userId: string; title: string; source: string; text: string; createdAt: string; memoryIds: string[] };
export type Memory = {
  id: string;
  userId: string;
  text: string;
  kind: "dato" | "preferencia" | "decision" | "proyecto" | "persona";
  source: string;
  sessionId?: string;
  createdAt: string;
  updatedAt: string;
  /** Versiones anteriores, cuando un dato nuevo corrige a uno viejo. */
  history: { text: string; at: string; source: string }[];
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
let queue: Promise<unknown> = Promise.resolve();

async function load(): Promise<Db> {
  if (cache) return cache;
  try {
    cache = JSON.parse(await fs.readFile(FILE, "utf8")) as Db;
    cache.events ||= [];
  } catch (e: any) {
    if (e?.code !== "ENOENT") throw e;
    const fresh = { secret: crypto.randomBytes(32).toString("hex"), users: [], keys: [], sessions: [], memories: [], events: [] };
    cache = ON_VERCEL || process.env.ESTELA_DEMO_SEED === "1"
      ? { ...fresh, ...((await import("./demo-data.json")).default as unknown as Omit<Db, "secret">) }
      : fresh;
    await save(cache);
  }
  return cache;
}

async function save(db: Db) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  const tmp = `${FILE}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2));
  await fs.rename(tmp, FILE);
}

/** Lee la base. No la cambies: para cambiarla usa `write`. */
export async function read<T>(fn: (db: Db) => T): Promise<T> {
  await queue;
  return fn(await load());
}

/** Cambia la base y la guarda. Las escrituras van en fila, una a la vez. */
export function write<T>(fn: (db: Db) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const db = await load();
    const out = await fn(db);
    await save(db);
    return out;
  });
  queue = run.catch(() => {});
  return run;
}

export const id = (p: string) => `${p}_${crypto.randomBytes(9).toString("base64url")}`;
export const now = () => new Date().toISOString();

/** Anota algo en la actividad. Se queda con lo último, para que el archivo no crezca sin fin. */
export function log(db: Db, e: Omit<Event, "id" | "at"> & { at?: string }) {
  db.events.push({ id: id("evt"), at: e.at || now(), ...e });
  if (db.events.length > 4000) db.events.splice(0, db.events.length - 4000);
}
