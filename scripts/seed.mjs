#!/usr/bin/env node
// Crea una cuenta de prueba con dos sesiones de ejemplo.
// Corre con la app encendida: `npm run dev` en una terminal y `npm run seed` en otra.
import { readFile } from "node:fs/promises";

const BASE = (process.env.ESTELA_URL || "http://localhost:3000").replace(/\/$/, "");
const email = "demo@estela.dev";
const password = "estela123";

const src = await readFile(new URL("../components/app/examples.ts", import.meta.url), "utf8");
const examples = [...src.matchAll(/title: "(.*?)",\s*source: "(.*?)",\s*text: `([\s\S]*?)`/g)].map(([, title, source, text]) => ({ title, source, text }));

async function post(path, body, cookie) {
  const r = await fetch(BASE + path, { method: "POST", headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) });
  return { r, data: await r.json().catch(() => ({})) };
}

let { r } = await post("/api/auth/register", { email, name: "Demo", password });
if (r.status === 400) ({ r } = await post("/api/auth/login", { email, password }));
if (!r.ok) {
  console.error("No pude entrar. ¿Está corriendo la app en", BASE, "?");
  process.exit(1);
}
const cookie = r.headers.get("set-cookie")?.split(";")[0];
for (const ex of examples) {
  const { data } = await post("/api/v1/sessions", ex, cookie);
  console.log(`· ${ex.title}: ${data.memories?.length ?? 0} recuerdos`);
}
console.log(`\nListo. Entra en ${BASE}/entrar con ${email} / ${password}`);
