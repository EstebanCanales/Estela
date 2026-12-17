import { currentUser } from "@/lib/auth";
import { write } from "@/lib/store";
import { body, fail, json } from "@/lib/http";

// Solo para `npm run seed`: deja la cuenta demo con tres semanas de historia.
// Funciona únicamente con la cuenta demo@estela.dev, y fuera de producción
// (o con ESTELA_DEMO=1), así que nunca toca datos de nadie más.
const DEMO = "demo@estela.dev";

export async function POST(req: Request) {
  if (process.env.NODE_ENV === "production" && process.env.ESTELA_DEMO !== "1") return fail("No disponible.", 404);
  const u = await currentUser();
  if (!u || u.email !== DEMO) return fail("Solo para la cuenta demo.", 403);
  const { action, since, at } = await body(req);

  if (action === "reset") {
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
    const from = Date.parse(since), to = Date.parse(at);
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
}
