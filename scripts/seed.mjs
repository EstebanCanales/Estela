#!/usr/bin/env node
// Deja una cuenta de prueba con tres semanas de historia: sesiones de varias IAs,
// llaves conectadas y consultas. Corre con la app encendida:
// `npm run dev` en una terminal y `npm run seed` en otra. Se puede correr las veces que quieras.
import { readFile } from "node:fs/promises";

const BASE = (process.env.ESTELA_URL || "http://localhost:3000").replace(/\/$/, "");
const email = "demo@estela.dev";
const password = "estela123";

const src = await readFile(new URL("../components/app/examples.ts", import.meta.url), "utf8");
const examples = Object.fromEntries(
  [...src.matchAll(/title: "(.*?)",\s*source: "(.*?)",\s*text: `([\s\S]*?)`/g)].map(([, title, source, text]) => [source, { title, source, text }])
);

let cookie = "";
async function call(path, { method = "POST", json, key } = {}) {
  const headers = { "content-type": "application/json" };
  if (key) headers.authorization = `Bearer ${key}`;
  else if (cookie) headers.cookie = cookie;
  const r = await fetch(BASE + path, { method, headers, body: json === undefined ? undefined : JSON.stringify(json) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok && r.status !== 400) throw new Error(`${path}: ${data.error || r.status}`);
  return { r, data };
}

let r;
try {
  ({ r } = await call("/api/auth/register", { json: { email, name: "Demo", password } }));
  if (r.status === 400) ({ r } = await call("/api/auth/login", { json: { email, password } }));
} catch {
  console.error("No pude entrar. ¿Está corriendo la app en", BASE, "?");
  process.exit(1);
}
cookie = r.headers.get("set-cookie")?.split(";")[0] || "";
await call("/api/dev/demo", { json: { action: "reset" } });

// Cada paso pasa "hace N días".
const ago = (d, h = 10) => new Date(Date.now() - d * 864e5 - (Math.random() * 3 + h - 10) * 36e5).toISOString();
async function day(d, fn) {
  const since = new Date(Date.now() - 1000).toISOString();
  await fn();
  await new Promise((r) => setTimeout(r, 30));
  await call("/api/dev/demo", { json: { action: "shift", since, at: ago(d) } });
}
const ask = (key, q) => call(`/api/v1/recall?q=${encodeURIComponent(q)}&limit=5`, { method: "GET", key });
const keys = {};

await day(21, () => call("/api/v1/sessions", { json: examples.Claude }));
await day(20, async () => {
  keys.claude = (await call("/api/v1/keys", { json: { name: "Claude Desktop" } })).data.token;
  await ask(keys.claude, "como le gustan las respuestas");
  await ask(keys.claude, "en que proyecto esta trabajando");
});
await day(15, () => call("/api/v1/sessions", { json: examples.Gemini }));
await day(13, async () => {
  keys.cursor = (await call("/api/v1/keys", { json: { name: "Cursor" } })).data.token;
  await ask(keys.cursor, "que base de datos usa");
  await ask(keys.cursor, "que gestor de paquetes prefiere");
});
await day(9, () => call("/api/v1/sessions", { json: examples.Cursor, key: keys.cursor }));
await day(6, async () => {
  await call("/api/v1/memories", { json: { text: "Le gusta que el código tenga comentarios en español", kind: "preferencia", source: "Escrito a mano" } });
  await ask(keys.claude, "quien hace el diseño");
});
await day(4, async () => {
  keys.agent = (await call("/api/v1/keys", { json: { name: "Agente de reservas" } })).data.token;
  await ask(keys.agent, "cuando sale la beta");
  await ask(keys.agent, "como cobra las reservas");
});
await day(2, async () => {
  await ask(keys.cursor, "que base de datos usa para las reservas");
  await ask(keys.cursor, "typescript estricto");
  await ask(keys.claude, "quien ayuda con el frontend");
});
await day(0.2, async () => {
  await ask(keys.claude, "que reuniones prefiere");
  await ask(keys.agent, "con cuantas barberias empieza la beta");
});

const { data } = await call("/api/v1/stats", { method: "GET" });
console.log(`Listo: ${data.memories} recuerdos, ${data.sessions} sesiones, ${data.recalls} consultas de ${data.connected} IAs.`);
console.log(`Entra en ${BASE}/entrar con ${email} / ${password}`);
