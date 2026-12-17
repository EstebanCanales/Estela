import { listMemories, remember, wipe, type Kind } from "@/lib/memory";
import { body, fail, json, optString, withUser } from "@/lib/http";

const KINDS = ["dato", "preferencia", "decision", "proyecto", "persona"];

export async function GET() {
  return withUser(async (u) => json({ memories: await listMemories(u.id) }));
}

// Guarda un recuerdo suelto, sin pasar por una sesión.
// `corrects: true` dice que reemplaza a un recuerdo anterior del mismo tipo.
export async function POST(req: Request) {
  return withUser(async (u) => {
    const { text = "", kind = "dato", source, corrects } = await body(req);
    const t = String(text).trim();
    if (t.length < 3) return fail("El recuerdo está vacío.");
    // Si no dice de dónde viene: con una llave, el nombre de la llave; desde la app, "API".
    const from = optString(source)?.trim() || (u.kind === "key" ? u.via : "API");
    const fact = { text: t.slice(0, 280), kind: (KINDS.includes(kind) ? kind : "dato") as Kind, corrects: corrects === true };
    const [o] = await remember(u.id, [fact], from.slice(0, 40), undefined, u.via);
    return json({ memory: o.memory, action: o.action, previous: o.previous }, 201);
  });
}

// Borra todo lo que Estela sabe de ti. Solo desde la app, y escribiendo BORRAR.
export async function DELETE(req: Request) {
  return withUser(async (u) => {
    if (u.kind !== "web") return fail("Esto solo se puede hacer desde la app.", 403);
    const { confirm = "" } = await body(req);
    if (confirm !== "BORRAR") return fail("Escribe BORRAR para confirmar.");
    return json({ ok: true, deleted: await wipe(u.id) });
  });
}
