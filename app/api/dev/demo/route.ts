import { currentUser } from "@/lib/auth";
import { write } from "@/lib/store";
import { body, fail, guard, json } from "@/lib/http";

// Solo para `npm run seed`: deja la cuenta demo con tres semanas de historia.
// Funciona únicamente con la cuenta demo@estela.dev, y fuera de producción.
// En producción (también con ESTELA_DEMO=1, la demo pública) está apagado salvo que
// ESTELA_DEMO_RESET=1, para que un visitante no le borre la demo a los demás.
// Y aun así, en producción `reset` se puede correr a lo sumo una vez por minuto.
const DEMO = "demo@estela.dev";
const RESET_EVERY = 60_000;
let lastReset = 0;

export async function POST(req: Request) {
  if (process.env.NODE_ENV === "production" && process.env.ESTELA_DEMO_RESET !== "1") return fail("No disponible.", 404);
  return guard(async () => {
    const u = await currentUser();
    if (!u) return fail("Inicia sesión.", 401);
    if (u.email !== DEMO) return fail("Solo para la cuenta demo.", 403);
    const { action, since, at } = await body(req, 16 * 1024);

    if (action === "reset") {
      const wait = process.env.NODE_ENV === "production" ? lastReset + RESET_EVERY - Date.now() : 0;
      if (wait > 0) return fail("Ya se reinició la demo hace poco. Prueba en un minuto.", 429, { "retry-after": String(Math.ceil(wait / 1000)) });
      lastReset = Date.now();
      await write((db) => {
        db.memories = db.memories.filter((m) => m.userId !== u.id);
        db.sessions = db.sessions.filter((s) => s.userId !== u.id);
        db.events = db.events.filter((e) => e.userId !== u.id);
        db.keys = db.keys.filter((k) => k.userId !== u.id);
      });
      return json({ ok: true });
    }

    // Mueve al pasado todo lo que se creó desde `since`, para que empiece en `at`.
    if (action === "shift") {
      const from = Date.parse(String(since)), to = Date.parse(String(at));
      if (!from || !to) return fail("Faltan fechas.");
      const move = (iso?: string) => (iso && Date.parse(iso) >= from ? new Date(to + (Date.parse(iso) - from)).toISOString() : iso);
      await write((db) => {
        for (const s of db.sessions) if (s.userId === u.id) s.createdAt = move(s.createdAt)!;
        for (const e of db.events) if (e.userId === u.id) e.at = move(e.at)!;
        for (const k of db.keys) if (k.userId === u.id) { k.createdAt = move(k.createdAt)!; k.lastUsedAt = move(k.lastUsedAt); }
        for (const m of db.memories) {
          if (m.userId !== u.id) continue;
          m.createdAt = move(m.createdAt)!;
          m.updatedAt = move(m.updatedAt)!;
          for (const h of m.history) h.at = move(h.at)!;
        }
      });
      return json({ ok: true });
    }
    return fail("Acción desconocida.");
  });
}
