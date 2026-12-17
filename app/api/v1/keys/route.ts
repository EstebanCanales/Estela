import { createKey, currentUser } from "@/lib/auth";
import { read } from "@/lib/store";
import { body, fail, json } from "@/lib/http";

// Las llaves se manejan solo desde la app (con la cookie), no con otra llave.
export async function GET() {
  const u = await currentUser();
  if (!u) return fail("Inicia sesión.", 401);
  const keys = await read((db) => db.keys.filter((k) => k.userId === u.id).map((k) => ({ id: k.id, name: k.name, prefix: k.prefix, createdAt: k.createdAt, lastUsedAt: k.lastUsedAt })));
  return json({ keys });
}

export async function POST(req: Request) {
  const u = await currentUser();
  if (!u) return fail("Inicia sesión.", 401);
  const { name = "" } = await body(req);
  return json(await createKey(u.id, String(name).slice(0, 40)), 201);
}
