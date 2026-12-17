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

async function secret() {
  return process.env.ESTELA_SECRET || (await read((db) => db.secret));
}
async function sign(value: string) {
  return crypto.createHmac("sha256", await secret()).update(value).digest("base64url");
}

export async function startSession(userId: string) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const value = `${userId}.${exp}`;
  (await cookies()).set(COOKIE, `${value}.${await sign(value)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}
export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export type PublicUser = Pick<User, "id" | "email" | "name">;
const pub = (u: User): PublicUser => ({ id: u.id, email: u.email, name: u.name });

/** Usuario de la cookie del navegador, o null. */
export async function currentUser(): Promise<PublicUser | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [userId, exp, sig] = raw.split(".");
  if (!userId || !exp || !sig) return null;
  const expected = await sign(`${userId}.${exp}`);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  if (Number(exp) < Date.now() / 1000) return null;
  const u = await read((db) => db.users.find((x) => x.id === userId));
  return u ? pub(u) : null;
}

/** Quien llama a la API, y por dónde: "Web" con la cookie, o el nombre de la llave. */
export type Caller = PublicUser & { via: string };

/** Para la API: acepta `Authorization: Bearer est_...` o la cookie. */
export async function apiUser(): Promise<Caller | null> {
  const auth = (await headers()).get("authorization") || "";
  const m = auth.match(/^Bearer\s+(est_[A-Za-z0-9_-]+)$/);
  if (!m) {
    const u = await currentUser();
    return u ? { ...u, via: "Web" } : null;
  }
  const hash = crypto.createHash("sha256").update(m[1]).digest("hex");
  return write((db) => {
    const k = db.keys.find((x) => x.hash === hash);
    if (!k) return null;
    k.lastUsedAt = now();
    const u = db.users.find((x) => x.id === k.userId);
    return u ? { ...pub(u), via: k.name } : null;
  });
}

export async function register(email: string, name: string, pw: string) {
  email = email.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Ese correo no parece válido." };
  if (pw.length < 8) return { error: "La contraseña necesita al menos 8 caracteres." };
  return write((db) => {
    if (db.users.some((u) => u.email === email)) return { error: "Ya hay una cuenta con ese correo." };
    const u: User = { id: id("usr"), email, name: name.trim() || email.split("@")[0], passHash: hashPassword(pw), createdAt: now() };
    db.users.push(u);
    return { user: pub(u) };
  });
}

export async function login(email: string, pw: string) {
  email = email.trim().toLowerCase();
  const u = await read((db) => db.users.find((x) => x.email === email));
  if (!u || !checkPassword(pw, u.passHash)) return { error: "Correo o contraseña incorrectos." };
  return { user: pub(u) };
}

export async function createKey(userId: string, name: string) {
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
