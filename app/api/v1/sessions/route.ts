import { read } from "@/lib/store";
import { ingestSession } from "@/lib/memory";
import { body, fail, json, withUser } from "@/lib/http";

// GET: tus sesiones. POST: guarda una sesión y saca sus recuerdos.
export async function GET() {
  return withUser(async (u) => {
    const sessions = await read((db) =>
      db.sessions
        .filter((s) => s.userId === u.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(({ text, ...s }) => ({ ...s, preview: text.slice(0, 160) }))
    );
    return json({ sessions });
  });
}

export async function POST(req: Request) {
  return withUser(async (u) => {
    const { text = "", title, source } = await body(req);
    if (String(text).trim().length < 10) return fail("La sesión está vacía.");
    const r = await ingestSession(u.id, { text: String(text), title, source }, u.via);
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
