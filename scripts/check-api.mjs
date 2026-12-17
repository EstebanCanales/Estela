#!/usr/bin/env node
// Pruebas de la API contra una Estela encendida. Crea cuentas de prueba nuevas, así que
// córrelo contra una base de prueba, nunca contra la de verdad:
//   ESTELA_DATA=/tmp/prueba.json ESTELA_DEMO_SEED=1 npx next start -p 3102
//   ESTELA_URL=http://localhost:3102 node scripts/check-api.mjs
// Sin dependencias. Sale con código 1 si algo falla.
const BASE = (process.env.ESTELA_URL || "http://localhost:3102").replace(/\/$/, "");
const run = Date.now().toString(36);
let failures = 0;

function ok(cond, name, extra = "") {
  if (cond) console.log(`  ok   ${name}`);
  else {
    failures++;
    console.log(`  FALLA ${name} ${extra}`);
  }
}

async function req(path, { method = "GET", json, raw, cookie, key, headers = {} } = {}) {
  const h = { ...headers };
  if (json !== undefined || raw !== undefined) h["content-type"] = "application/json";
  if (cookie) h.cookie = cookie;
  if (key) h.authorization = `Bearer ${key}`;
  const r = await fetch(BASE + path, { method, headers: h, body: raw !== undefined ? raw : json === undefined ? undefined : JSON.stringify(json) });
  const text = await r.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: r.status, data, headers: r.headers };
}

let n = 0;
async function user(tag = "u") {
  const email = `t_${tag}_${run}_${n++}@prueba.dev`;
  const r = await req("/api/auth/register", { method: "POST", json: { email, name: tag, password: "clave-segura-1" } });
  if (r.status !== 201) throw new Error(`registro ${r.status} ${JSON.stringify(r.data)}`);
  const cookie = r.headers.get("set-cookie").split(";")[0];
  return { email, cookie, id: r.data.user.id };
}
const session = (u, text, extra = {}) => req("/api/v1/sessions", { method: "POST", cookie: u.cookie, json: { text, ...extra } });
const memories = async (u) => (await req("/api/v1/memories", { cookie: u.cookie })).data.memories;

async function bug1() {
  console.log("1. Una llave llamada Web no pasa por la app");
  const u = await user("b1");
  const r = await req("/api/v1/keys", { method: "POST", cookie: u.cookie, json: { name: "Web" } });
  ok(r.status === 400, "no se puede crear una llave llamada Web", r.status);
  const r2 = await req("/api/v1/keys", { method: "POST", cookie: u.cookie, json: { name: " web " } });
  ok(r2.status === 400, "tampoco ' web '", r2.status);
  const k = (await req("/api/v1/keys", { method: "POST", cookie: u.cookie, json: { name: "Claude" } })).data.token;
  await req("/api/v1/memories", { method: "POST", key: k, json: { text: "Prefiero el té verde" } });
  const d = await req("/api/v1/memories", { method: "DELETE", key: k, json: { confirm: "BORRAR" } });
  ok(d.status === 403, "una llave no puede borrar todo", d.status);
  ok((await memories(u)).length === 1, "los recuerdos siguen ahí");
  await req("/api/v1/recall?q=te&peek=1", { key: k });
  const s = (await req("/api/v1/stats", { cookie: u.cookie })).data;
  ok(s.recalls === 1, "peek=1 con llave igual cuenta la consulta", s.recalls);
  const w = await req("/api/v1/memories", { method: "DELETE", cookie: u.cookie, json: { confirm: "BORRAR" } });
  ok(w.status === 200 && w.data.deleted === 1, "desde la app sí se puede borrar todo", w.status);
}

async function bug2and15and16() {
  console.log("2/15/16. Borrar una sesión con sus recuerdos");
  // A: la sesión 2 repite lo de la 1 y agrega algo nuevo.
  const u = await user("b2a");
  const s1 = (await session(u, "Usuario: Prefiero respuestas cortas y directas.")).data.session.id;
  const s2r = await session(u, "Usuario: Prefiero respuestas cortas y directas.\nUsuario: Vivo en Heredia, Costa Rica.");
  const s2 = s2r.data.session.id;
  ok(s2r.data.memories.some((m) => m.action === "repetido"), "la sesión 2 repite la preferencia");
  const del = await req(`/api/v1/sessions/${s2}?recuerdos=1`, { method: "DELETE", cookie: u.cookie });
  ok(del.status === 200 && del.data.deleted === 1, "borra solo el recuerdo nuevo de la sesión 2", JSON.stringify(del.data));
  const left = await memories(u);
  ok(left.length === 1 && /respuestas cortas/.test(left[0].text), "la preferencia de la sesión 1 sigue", JSON.stringify(left.map((m) => m.text)));
  const d1 = (await req(`/api/v1/sessions/${s1}`, { cookie: u.cookie })).data;
  ok(d1.memories.length === 1, "la sesión 1 sigue mostrando su recuerdo");

  // B: la sesión 2 corrige lo de la 1; se borra la 1.
  const v = await user("b2b");
  const t1 = (await session(v, "Usuario: Uso pnpm para todo.")).data.session.id;
  const t2r = await session(v, "Usuario: Ya no uso pnpm, ahora uso bun.");
  const t2 = t2r.data.session.id;
  ok(t2r.data.memories[0]?.action === "corregido", "la sesión 2 corrige", JSON.stringify(t2r.data.memories));
  await req(`/api/v1/sessions/${t1}?recuerdos=1`, { method: "DELETE", cookie: v.cookie });
  let mv = await memories(v);
  ok(mv.length === 1 && /bun/.test(mv[0].text), "el valor actual (de la sesión 2) sigue", JSON.stringify(mv.map((m) => m.text)));
  const list = (await req("/api/v1/sessions", { cookie: v.cookie })).data.sessions;
  const t2row = list.find((x) => x.id === t2);
  const t2detail = (await req(`/api/v1/sessions/${t2}`, { cookie: v.cookie })).data;
  ok(t2row.memoryIds.length === 1 && t2detail.memories.length === 1, "15: la lista y el detalle de la sesión 2 coinciden (1)");
  ok(mv[0].sessionId === t2, "el recuerdo apunta a la sesión 2");

  // C: borrar la sesión que corrigió devuelve la versión anterior.
  const w = await user("b2c");
  await session(w, "Usuario: Uso pnpm para todo.");
  const c2 = (await session(w, "Usuario: Ya no uso pnpm, ahora uso bun.")).data.session.id;
  const dc = await req(`/api/v1/sessions/${c2}?recuerdos=1`, { method: "DELETE", cookie: w.cookie });
  const mw = await memories(w);
  ok(dc.data.restored === 1 && mw.length === 1 && /pnpm para todo/.test(mw[0].text) && !mw[0].history.length, "la corrección se deshace", JSON.stringify(mw));

  // 15 con forget: borrar un recuerdo a mano lo saca de la cuenta de la sesión.
  // 16: borrar solo la conversación deja al recuerdo sin sesión.
  const x = await user("b16");
  const xs = (await session(x, "Usuario: Me llamo Marta y vivo en Heredia.")).data.session.id;
  const dd = await req(`/api/v1/sessions/${xs}`, { method: "DELETE", cookie: x.cookie });
  const mx = await memories(x);
  ok(dd.status === 200 && mx.length >= 1 && mx.every((m) => !m.sessionId), "16: los recuerdos ya no apuntan a la sesión borrada", JSON.stringify(mx));
}

async function bug3() {
  console.log("3. El tope de actividad es por persona");
  const a = await user("b3a");
  await session(a, "Usuario: Prefiero el café sin azúcar siempre.");
  const before = (await req("/api/v1/activity?limit=400", { cookie: a.cookie })).data.events.length;
  const b = await user("b3b");
  const kb = (await req("/api/v1/keys", { method: "POST", cookie: b.cookie, json: { name: "Bot" } })).data.token;
  const N = Number(process.env.CHECK_FLOOD || 4100);
  for (let i = 0; i < N; i += 50) await Promise.all(Array.from({ length: Math.min(50, N - i) }, () => req("/api/v1/recall?q=cafe", { key: kb })));
  const after = (await req("/api/v1/activity?limit=400", { cookie: a.cookie })).data.events.length;
  ok(before > 0 && after === before, `la actividad de A no cambia (${before} → ${after})`);
  const sb = (await req("/api/v1/stats", { cookie: b.cookie })).data;
  ok(sb.recalls <= 4000, `B queda topado en 4000 (${sb.recalls})`);
}

async function bug4and5() {
  console.log("4. 'Ahora' no pisa un recuerdo que no tiene que ver");
  const u = await user("b4");
  await session(u, "Usuario: Uso una Mac para programar.");
  const r = await session(u, "Usuario: Ahora tengo una bicicleta para ir a programar.");
  ok(r.data.memories.every((m) => m.action === "nuevo"), "la bicicleta es nueva", JSON.stringify(r.data.memories));
  ok((await memories(u)).some((m) => /Mac/.test(m.text)), "la Mac sigue");
  const v = await user("b4b");
  await session(v, "Usuario: Estoy construyendo una app de reservas para barberías.");
  const r2 = await session(v, "Usuario: Ahora estoy trabajando en una app de recetas.");
  ok(r2.data.memories.every((m) => m.action === "nuevo"), "la app de recetas es nueva", JSON.stringify(r2.data.memories));
  const w = await user("b4c");
  await session(w, "Usuario: Uso pnpm para todo.");
  const r3 = await session(w, "Usuario: Ya no uso pnpm, ahora uso bun.");
  ok(r3.data.memories[0]?.action === "corregido", "una corrección de verdad sigue funcionando");

  console.log("5. Volver a un valor anterior");
  const r4 = await session(w, "Usuario: Uso pnpm para todo.");
  ok(r4.data.memories[0]?.action === "corregido", "vuelve a pnpm", JSON.stringify(r4.data.memories));
  const mw = await memories(w);
  ok(mw.length === 1 && /pnpm para todo/.test(mw[0].text), "el recuerdo dice pnpm", JSON.stringify(mw.map((m) => m.text)));
  // Guardar otra vez la conversación entera no deja el valor viejo.
  const x = await user("b5b");
  const conv = "Usuario: Uso pnpm para todo.\nUsuario: Ya no uso pnpm, ahora uso bun.";
  await session(x, conv);
  await session(x, conv);
  const mx = await memories(x);
  ok(mx.length === 1 && /bun/.test(mx[0].text), "la misma conversación dos veces termina en bun", JSON.stringify(mx.map((m) => [m.text, m.history.length])));
}

async function bug6and7and20() {
  console.log("6. Cuerpo null");
  const u = await user("b6");
  const k = (await req("/api/v1/keys", { method: "POST", cookie: u.cookie, json: { name: "K" } })).data.token;
  const mem = (await req("/api/v1/memories", { method: "POST", cookie: u.cookie, json: { text: "Prefiero el té" } })).data.memory.id;
  for (const [m, p, auth] of [
    ["POST", "/api/auth/register", {}],
    ["POST", "/api/auth/login", {}],
    ["POST", "/api/v1/memories", { key: k }],
    ["POST", "/api/v1/sessions", { key: k }],
    ["POST", "/api/v1/keys", { cookie: u.cookie }],
    ["PATCH", `/api/v1/memories/${mem}`, { key: k }],
    ["DELETE", "/api/v1/memories", { cookie: u.cookie }],
  ]) {
    for (const raw of ["null", "[]", "42", "\"x\""]) {
      const r = await req(p, { method: m, raw, ...auth });
      ok(r.status < 500 && typeof r.data === "object", `${m} ${p} con ${raw} → ${r.status}`);
    }
  }
  console.log("7. title/source que no son texto");
  const a = await session(u, "Usuario: prefiero el té verde siempre", { title: 123 });
  ok(a.status === 201, "title numérico", a.status);
  const b = await session(u, "Usuario: prefiero el té verde siempre", { source: { x: 1 } });
  ok(b.status === 201 && b.data.session.source === "Manual", "source objeto", JSON.stringify(b.data.session));
  console.log("20. Códigos de estado");
  ok((await req("/api/auth/login", { method: "POST", json: {} })).status === 400, "login sin datos → 400");
  ok((await req("/api/auth/login", { method: "POST", json: { email: "x@y.z" } })).status === 400, "login sin contraseña → 400");
  const big = await session(u, "Usuario: prefiero " + "a".repeat(70000));
  ok(big.status === 413, "sesión de más de 60 000 caracteres → 413", big.status);
  const huge = await req("/api/v1/sessions", { method: "POST", key: k, raw: JSON.stringify({ text: "x".repeat(2_000_000) }) });
  ok(huge.status === 413, "cuerpo de 2 MB → 413", huge.status);
}

async function bug8() {
  console.log("8. Firma con caracteres multibyte");
  const u = await user("b8");
  const [, val] = u.cookie.split("=");
  const parts = val.split(".");
  const sig = parts.pop();
  const bad = `estela_s=${parts.join(".")}.${encodeURIComponent("é" + "a".repeat(sig.length - 1))}`;
  ok((await req("/api/v1/stats", { cookie: bad })).status === 401, "/api/v1/stats → 401");
  const page = await fetch(BASE + "/app", { headers: { cookie: bad }, redirect: "manual" });
  ok(page.status === 307 || page.status === 302 || page.status === 303, `/app redirige (${page.status})`);
}

async function bug12() {
  console.log("12. Conectar: sin ruta del servidor ni host falso");
  const u = await user("b12");
  const r = await fetch(BASE + "/app/conectar", { headers: { cookie: u.cookie, "x-forwarded-host": "evil.example" } });
  const html = await r.text();
  ok(r.status === 200, "la página carga");
  ok(!html.includes("evil.example"), "no usa x-forwarded-host");
  ok(!/\/home\/|\/var\/task|\/tmp\/wt/.test(html), "no muestra rutas del servidor");
  ok(html.includes("./scripts/mcp.mjs"), "muestra ./scripts/mcp.mjs");
  const r2 = await fetch(BASE + "/app/conectar", { headers: { cookie: u.cookie, host: "evil.example/<x>" } });
  ok(!(await r2.text()).includes("<x>"), "un Host raro no se usa");
}

async function bug13and14() {
  console.log("13. Formato 'You said: / ChatGPT said:'");
  const u = await user("b13");
  const r = await session(u, "You said:\nPrefiero TypeScript sobre JavaScript.\nChatGPT said:\nSiempre recomiendo usar ESLint. Me gusta que preguntes eso.");
  const texts = r.data.memories.map((m) => m.text);
  ok(texts.some((t) => /TypeScript/.test(t)) && !texts.some((t) => /ESLint|Me gusta/.test(t)), "solo lo de la persona", JSON.stringify(texts));
  ok(r.data.session.title !== "You said:" && /TypeScript/.test(r.data.session.title), "el título no es el encabezado", r.data.session.title);
  const r2 = await session(u, "Dijiste:\nMe encanta el café de Tarrazú.\nChatGPT dijo:\nSiempre recomiendo el de Naranjo.");
  const t2 = r2.data.memories.map((m) => m.text);
  ok(t2.some((t) => /Tarraz/.test(t)) && !t2.some((t) => /Naranjo/.test(t)), "también en español", JSON.stringify(t2));
  console.log("14. Texto no latino");
  const v = await user("b14");
  const k = (await req("/api/v1/keys", { method: "POST", cookie: v.cookie, json: { name: "K" } })).data.token;
  const a = await req("/api/v1/memories", { method: "POST", key: k, json: { text: "日本語のメモリーです、とても大事" } });
  const b = await req("/api/v1/memories", { method: "POST", key: k, json: { text: "日本語のメモリーです、とても大事" } });
  ok(a.data.action === "nuevo" && b.data.action === "repetido", "se reconoce repetido", `${a.data.action} ${b.data.action}`);
  const q = await req(`/api/v1/recall?q=${encodeURIComponent("日本語")}`, { key: k });
  ok(q.data.memories.length === 1, "recall q=日本語 lo encuentra", q.data.memories.length);
  await req("/api/v1/memories", { method: "POST", key: k, json: { text: "Мой любимый язык программирования Python" } });
  const q2 = await req(`/api/v1/recall?q=${encodeURIComponent("язык Python")}`, { key: k });
  ok(q2.data.memories.length === 1, "cirílico también", q2.data.memories.length);
}

async function bug18and19() {
  console.log("18. Editar con el mismo texto");
  const u = await user("b18");
  const m = (await req("/api/v1/memories", { method: "POST", cookie: u.cookie, json: { text: "Prefiero el té verde" } })).data.memory;
  const e = await req(`/api/v1/memories/${m.id}`, { method: "PATCH", cookie: u.cookie, json: { text: "  Prefiero el té verde " } });
  ok(e.status === 200 && e.data.memory.history.length === 0 && e.data.memory.source !== "Corregido a mano", "sin historial ni 'Corregido a mano'");
  console.log("19. Repetido no cambia updatedAt");
  await new Promise((r) => setTimeout(r, 20));
  const again = await req("/api/v1/memories", { method: "POST", cookie: u.cookie, json: { text: "Prefiero el té verde" } });
  ok(again.data.action === "repetido" && again.data.memory.updatedAt === m.updatedAt && again.data.memory.seenAt, "updatedAt igual, seenAt nuevo", JSON.stringify(again.data.memory));
}

async function bug21and22() {
  console.log("21. Largos máximos al registrarse");
  const r = await req("/api/auth/register", { method: "POST", json: { email: `t_long_${run}@prueba.dev`, name: "x".repeat(200_000), password: "clave-segura-1" } });
  ok(r.status === 400 || r.status === 413, "nombre de 200 000 caracteres", r.status);
  const r2 = await req("/api/auth/register", { method: "POST", json: { email: `t_long2_${run}@prueba.dev`, name: "x".repeat(81), password: "clave-segura-1" } });
  ok(r2.status === 400, "nombre de 81", r2.status);
  const r3 = await req("/api/auth/register", { method: "POST", json: { email: `t_long3_${run}@prueba.dev`, name: "ok", password: "x".repeat(257) } });
  ok(r3.status === 400, "contraseña de 257", r3.status);
  console.log("22. Tiempo igual y límite de intentos");
  const u = await user("b22");
  const ip = { "x-forwarded-for": `10.9.${n}.1` };
  const time = async (email) => {
    const t = performance.now();
    await req("/api/auth/login", { method: "POST", json: { email, password: "mala-clave-123" }, headers: { "x-forwarded-for": `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.7` } });
    return performance.now() - t;
  };
  const med = (a) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
  const unknown = [], known = [];
  for (let i = 0; i < 6; i++) {
    unknown.push(await time(`nadie_${run}_${i}@prueba.dev`));
    known.push(await time(u.email));
  }
  ok(med(unknown) > med(known) * 0.5, `correo desconocido ${med(unknown).toFixed(1)} ms vs conocido ${med(known).toFixed(1)} ms`);
  const codes = [];
  for (let i = 0; i < 7; i++) codes.push((await req("/api/auth/login", { method: "POST", json: { email: u.email, password: "mala-clave-123" }, headers: ip })).status);
  ok(codes.slice(0, 5).every((c) => c === 401) && codes[5] === 429, `5 intentos y después 429 (${codes.join(",")})`);
  const good = await req("/api/auth/login", { method: "POST", json: { email: u.email, password: "clave-segura-1" }, headers: ip });
  ok(good.status === 429, "bloqueado también con la clave buena desde esa IP", good.status);
  const other = await req("/api/auth/login", { method: "POST", json: { email: u.email, password: "clave-segura-1" }, headers: { "x-forwarded-for": "10.200.1.1" } });
  ok(other.status === 200, "desde otra IP entra", other.status);
}

async function bug23() {
  console.log("23. Cerrar sesión invalida la cookie");
  const u = await user("b23");
  ok((await req("/api/v1/stats", { cookie: u.cookie })).status === 200, "antes: 200");
  const out = await req("/api/auth/logout", { method: "POST", cookie: u.cookie });
  ok(out.status === 200, "logout");
  ok((await req("/api/v1/stats", { cookie: u.cookie })).status === 401, "después: la cookie vieja da 401");
  const again = await req("/api/auth/login", { method: "POST", json: { email: u.email, password: "clave-segura-1" }, headers: { "x-forwarded-for": "10.201.1.1" } });
  const c2 = again.headers.get("set-cookie").split(";")[0];
  ok((await req("/api/v1/stats", { cookie: c2 })).status === 200, "la cookie nueva sirve");
}

async function bug28() {
  console.log("28. Export en Markdown");
  const u = await user("b28");
  await req("/api/v1/memories", { method: "POST", cookie: u.cookie, json: { text: "Dato raro\n## no es un título" } });
  await req("/api/v1/memories", { method: "POST", cookie: u.cookie, json: { text: "# Tampoco esto es un título" } });
  const md = (await req("/api/v1/export?formato=md", { cookie: u.cookie })).data;
  const heads = md.split("\n").filter((l) => /^#/.test(l));
  ok(heads.length === 2, "solo el título y una sección", JSON.stringify(heads));
}

async function bug29() {
  console.log("29. remember con corrects y el nombre de la llave");
  const u = await user("b29");
  const k = (await req("/api/v1/keys", { method: "POST", cookie: u.cookie, json: { name: "Claude Desktop" } })).data.token;
  const a = await req("/api/v1/memories", { method: "POST", key: k, json: { text: "Usa pnpm para todo", kind: "dato" } });
  ok(a.data.memory.source === "Claude Desktop", "source es el nombre de la llave", a.data.memory.source);
  const b = await req("/api/v1/memories", { method: "POST", key: k, json: { text: "Ya no usa pnpm: ahora usa bun en sus proyectos", kind: "dato", corrects: true } });
  ok(b.data.action === "corregido", "corrects: true corrige", b.data.action);
}

const only = process.argv.slice(2);
const all = { bug1, bug2and15and16, bug4and5, bug6and7and20, bug8, bug12, bug13and14, bug18and19, bug21and22, bug23, bug28, bug29, bug3 };
for (const [name, fn] of Object.entries(all)) {
  if (only.length && !only.some((o) => name.includes(o))) continue;
  try {
    await fn();
  } catch (e) {
    failures++;
    console.log(`  FALLA ${name}: ${e.stack || e}`);
  }
}
console.log(failures ? `\n${failures} fallas` : "\nTodo bien");
process.exit(failures ? 1 : 0);
