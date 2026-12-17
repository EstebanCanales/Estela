import { read } from "@/lib/store";
import { deleteSession } from "@/lib/memory";
import { fail, json, withUser } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

// GET: la sesión completa y los recuerdos que dejó.
export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  return withUser(async (u) => {
    const out = await read((db) => {
      const s = db.sessions.find((x) => x.id === id && x.userId === u.id);
      if (!s) return null;
      const memories = db.memories.filter((m) => m.userId === u.id && (s.memoryIds.includes(m.id) || m.sessionId === s.id));
      const alive = new Set(memories.map((m) => m.id));
      return { session: { ...s, memoryIds: s.memoryIds.filter((x) => alive.has(x)) }, memories };
    });
    return out ? json(out) : fail("No existe esa sesión.", 404);
  });
}

// DELETE: borra la conversación. Con ?recuerdos=1 también olvida lo que dejó (solo lo
// que esa sesión creó; lo que corrigió vuelve a su versión anterior).
export async function DELETE(req: Request, { params }: Ctx) {
  const { id } = await params;
  const also = new URL(req.url).searchParams.get("recuerdos") === "1";
  return withUser(async (u) => {
    const r = await deleteSession(u.id, id, also, u.via);
    return r ? json({ ok: true, ...r }) : fail("No existe esa sesión.", 404);
  });
}
