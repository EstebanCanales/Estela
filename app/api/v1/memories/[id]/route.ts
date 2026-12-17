import { editMemory, forget } from "@/lib/memory";
import { body, fail, json, withUser } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  return withUser(async (u) => {
    const { text = "" } = await body(req);
    if (String(text).trim().length < 3) return fail("El recuerdo está vacío.");
    const m = await editMemory(u.id, id, String(text), u.via);
    return m ? json({ memory: m }) : fail("No existe ese recuerdo.", 404);
  });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  return withUser(async (u) => ((await forget(u.id, id, u.via)) ? json({ ok: true }) : fail("No existe ese recuerdo.", 404)));
}
