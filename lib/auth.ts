import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { read, write, id, now, log, type User } from "./store";

const COOKIE = "estela_s";
const MAX_AGE = 60 * 60 * 24 * 14; // 14 días

export function hashPassword(pw: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const h = crypto.scryptSync(pw, salt, 32).toString("hex");
  return `${salt}:${h}`;
}
function checkPassword(pw: string, stored: string) {
  const [salt, h] = stored.split(":");
  const got = crypto.scryptSync(pw, salt, 32);
  const want = Buffer.from(h, "hex");
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}

/** Un hash de mentira: con un correo que no existe igual se corre scrypt, así tarda lo mismo. */
let dummy: string | null = null;
const dummyHash = () => (dummy ||= hashPassword(crypto.randomBytes(16).toString("hex")));

async function secret() {
  return process.env.ESTELA_SECRET || (await read((db) => db.secret));
}
async function sign(value: string) {
  return crypto.createHmac("sha256", await secret()).update(value).digest("base64url");
}
function sameText(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

// La cookie es `usuario.vence.versión.firma`. La versión sube al cerrar sesión, así que
// las cookies anteriores dejan de valer. Las cookies viejas (`usuario.vence.firma`)
// valen solo mientras la persona no haya cerrado sesión nunca.
export async function startSession(userId: string) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const ver = await read((db) => db.users.find((u) => u.id === userId)?.sessionVersion || 0);
  const value = `${userId}.${exp}.${ver}`;
  (await cookies()).set(COOKIE, `${value}.${await sign(value)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

/** Cierra la sesión: borra la cookie y la invalida (también si alguien la copió). */
export async function endSession() {
  const u = await currentUser();
  if (u) {
    await write((db) => {
      const x = db.users.find((y) => y.id === u.id);
      if (x) x.sessionVersion = (x.sessionVersion || 0) + 1;
    });
  }
  (await cookies()).delete(COOKIE);
}

export type PublicUser = Pick<User, "id" | "email" | "name">;
const pub = (u: User): PublicUser => ({ id: u.id, email: u.email, name: u.name });

/** Usuario de la cookie del navegador, o null. */
export async function currentUser(): Promise<PublicUser | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 3 && parts.length !== 4) return null;
  const [userId, exp] = parts;
  const sig = parts[parts.length - 1];
  const ver = parts.length === 4 ? parts[2] : null;
  if (!userId || !exp || !sig || (ver !== null && !/^\d+$/.test(ver))) return null;
  const expected = await sign(parts.slice(0, -1).join("."));
  if (!sameText(sig, expected)) return null;
  if (Number(exp) < Date.now() / 1000) return null;
  const u = await read((db) => db.users.find((x) => x.id === userId));
  if (!u || (u.sessionVersion || 0) !== Number(ver ?? 0)) return null;
  return pub(u);
}

/**
 * Quien llama a la API. `kind` dice cómo entró (la cookie de la app o una llave) y es lo
 * que hay que revisar para permitir algo. `via` es solo para mostrar: "Web" con la cookie,
 * o el nombre de la llave.
 */
export type Caller = PublicUser & { kind: "web" | "key"; via: string };

/** Nombres de llave que se confundirían con la app. */
const reservedKeyName = (name: string) => name.trim().toLowerCase() === "web";

/** Cada cuánto se guarda `lastUsedAt` de una llave, como mucho. */
const LAST_USED_EVERY = 60_000;

/** Para la API: acepta `Authorization: Bearer est_...` o la cookie. */
export async function apiUser(): Promise<Caller | null> {
  const auth = (await headers()).get("authorization") || "";
  const m = auth.match(/^Bearer\s+(est_[A-Za-z0-9_-]+)$/);
  if (!m) {
    const u = await currentUser();
    return u ? { ...u, kind: "web", via: "Web" } : null;
  }
  const hash = crypto.createHash("sha256").update(m[1]).digest("hex");
  const found = await read((db) => {
    const k = db.keys.find((x) => x.hash === hash);
    const u = k && db.users.find((x) => x.id === k.userId);
    return k && u ? { k, u } : null;
  });
  if (!found) return null;
  const { k, u } = found;
  // Guardar en cada llamada reescribe todo el archivo: se anota a lo sumo una vez por minuto.
  const stale = (iso?: string) => !iso || Date.now() - Date.parse(iso) >= LAST_USED_EVERY;
  if (stale(k.lastUsedAt)) {
    await write((db) => {
      const x = db.keys.find((y) => y.id === k.id);
      if (x && stale(x.lastUsedAt)) x.lastUsedAt = now();
    });
  }
  // Una llave vieja llamada "Web" no debe verse como si fueras tú en la app.
  const via = reservedKeyName(k.name) ? `${k.name} (llave)` : k.name;
  return { ...pub(u), kind: "key", via };
}

export const LIMITS = { name: 80, email: 254, password: 256 };

export async function register(email: string, name: string, pw: string) {
  email = email.trim().toLowerCase();
  name = name.trim();
  if (!email || !pw) return { error: "Faltan el correo o la contraseña." };
  if (email.length > LIMITS.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Ese correo no parece válido." };
  if (name.length > LIMITS.name) return { error: `El nombre puede tener hasta ${LIMITS.name} caracteres.` };
  if (pw.length < 8) return { error: "La contraseña necesita al menos 8 caracteres." };
  if (pw.length > LIMITS.password) return { error: `La contraseña puede tener hasta ${LIMITS.password} caracteres.` };
  return write((db) => {
    if (db.users.some((u) => u.email === email)) return { error: "Ya hay una cuenta con ese correo." };
    const u: User = { id: id("usr"), email, name: name || email.split("@")[0], passHash: hashPassword(pw), createdAt: now() };
    db.users.push(u);
    return { user: pub(u) };
  });
}

/* ───────── límite de intentos al entrar (en memoria, por instancia) ───────── */

const WINDOW = 15 * 60_000;
const MAX_PER_EMAIL_IP = 5;
const MAX_PER_IP = 50;
const attempts = new Map<string, { n: number; since: number }>();

function tooMany(key: string, max: number) {
  const a = attempts.get(key);
  if (!a) return 0;
  const left = a.since + WINDOW - Date.now();
  if (left <= 0) {
    attempts.delete(key);
    return 0;
  }
  return a.n >= max ? Math.ceil(left / 1000) : 0;
}
function failed(key: string) {
  const a = attempts.get(key);
  if (!a || a.since + WINDOW <= Date.now()) attempts.set(key, { n: 1, since: Date.now() });
  else a.n++;
  if (attempts.size > 10_000) {
    const t = Date.now();
    for (const [k, v] of attempts) if (v.since + WINDOW <= t) attempts.delete(k);
  }
}

export async function login(email: string, pw: string, ip = "local"): Promise<{ user: PublicUser } | { error: string; status: number; retryAfter?: number }> {
  email = email.trim().toLowerCase();
  if (!email || !pw) return { error: "Faltan el correo o la contraseña.", status: 400 };
  const pair = `e:${email}|${ip}`, byIp = `i:${ip}`;
  const wait = Math.max(tooMany(pair, MAX_PER_EMAIL_IP), tooMany(byIp, MAX_PER_IP));
  if (wait) return { error: "Demasiados intentos. Prueba de nuevo en unos minutos.", status: 429, retryAfter: wait };
  const u = email.length <= LIMITS.email ? await read((db) => db.users.find((x) => x.email === email)) : undefined;
  // Siempre se corre scrypt (con un hash de mentira si no hay cuenta), para no delatar qué correos existen.
  const ok = pw.length <= LIMITS.password && checkPassword(pw, u ? u.passHash : dummyHash());
  if (!u || !ok) {
    failed(pair);
    failed(byIp);
    return { error: "Correo o contraseña incorrectos.", status: 401 };
  }
  attempts.delete(pair);
  return { user: pub(u) };
}

export async function createKey(userId: string, name: string) {
  if (reservedKeyName(name)) return { error: "Ese nombre está reservado para la app. Usa otro, por ejemplo el de la IA." };
  const token = `est_${crypto.randomBytes(24).toString("base64url")}`;
  const k = {
    id: id("key"),
    userId,
    name: name.trim() || "Mi llave",
    prefix: token.slice(0, 10),
    hash: crypto.createHash("sha256").update(token).digest("hex"),
    createdAt: now(),
  };
  await write((db) => {
    db.keys.push(k);
    log(db, { userId, type: "llave", via: "Web", text: `Creaste la llave ${k.name}` });
  });
  return { token, key: { id: k.id, name: k.name, prefix: k.prefix, createdAt: k.createdAt } };
}
