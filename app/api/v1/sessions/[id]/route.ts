import { read, write, log } from "@/lib/store";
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
      return { session: s, memories };
    });
    return out ? json(out) : fail("No existe esa sesión.", 404);
  });
}

// DELETE: borra la conversación. Con ?recuerdos=1 también olvida lo que dejó.
export async function DELETE(req: Request, { params }: Ctx) {
  const { id } = await params;
  const also = new URL(req.url).searchParams.get("recuerdos") === "1";
  return withUser(async (u) => {
    const ok = await write((db) => {
      const i = db.sessions.findIndex((x) => x.id === id && x.userId === u.id);
      if (i < 0) return false;
      const [s] = db.sessions.splice(i, 1);
      let n = 0;
      if (also) {
        const before = db.memories.length;
        db.memories = db.memories.filter((m) => !(m.userId === u.id && s.memoryIds.includes(m.id)));
        n = before - db.memories.length;
      }
      log(db, { userId: u.id, type: "olvidado", via: u.via, text: also ? `Borraste la sesión ${s.title} y sus ${n} recuerdos` : `Borraste la sesión ${s.title}` });
      return true;
    });
    return ok ? json({ ok: true }) : fail("No existe esa sesión.", 404);
  });
}
