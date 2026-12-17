import { read } from "@/lib/store";
import { ingestSession, MAX_SESSION } from "@/lib/memory";
import { body, fail, json, optString, withUser } from "@/lib/http";

// GET: tus sesiones. POST: guarda una sesión y saca sus recuerdos.
export async function GET() {
  return withUser(async (u) => {
    const sessions = await read((db) => {
      // Solo cuentan los recuerdos que todavía existen.
      const alive = new Set(db.memories.filter((m) => m.userId === u.id).map((m) => m.id));
      return db.sessions
        .filter((s) => s.userId === u.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((s) => ({
          id: s.id,
          userId: s.userId,
          title: s.title,
          source: s.source,
          createdAt: s.createdAt,
          memoryIds: s.memoryIds.filter((x) => alive.has(x)),
          preview: s.text.slice(0, 160),
        }));
    });
    return json({ sessions });
  });
}

export async function POST(req: Request) {
  return withUser(async (u) => {
    const { text = "", title, source } = await body(req);
    const t = String(text).trim();
    if (t.length < 10) return fail("La sesión está vacía.");
    if (t.length > MAX_SESSION) return fail(`La sesión es muy larga: el máximo es ${MAX_SESSION.toLocaleString("es")} caracteres.`, 413);
    // Si no dice de dónde viene: con una llave, el nombre de la llave.
    const from = optString(source)?.trim() || (u.kind === "key" ? u.via : undefined);
    const r = await ingestSession(u.id, { text: t, title: optString(title), source: from }, u.via);
    return json(
      {
        session: { id: r.session.id, title: r.session.title, source: r.session.source, createdAt: r.session.createdAt },
        extractedBy: r.by,
        memories: r.outcomes.map((o) => ({ id: o.memory.id, text: o.memory.text, kind: o.memory.kind, action: o.action, previous: o.previous })),
      },
      201
    );
  });
}
