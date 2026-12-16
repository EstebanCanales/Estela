import { currentUser } from "@/lib/auth";
import { write, log } from "@/lib/store";
import { fail, json } from "@/lib/http";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await currentUser();
  if (!u) return fail("Inicia sesión.", 401);
  const ok = await write((db) => {
    const i = db.keys.findIndex((k) => k.id === id && k.userId === u.id);
    if (i >= 0) {
      const [k] = db.keys.splice(i, 1);
      log(db, { userId: u.id, type: "llave", via: "Web", text: `Revocaste la llave ${k.name}` });
    }
    return i >= 0;
  });
  return ok ? json({ ok: true }) : fail("No existe esa llave.", 404);
}
