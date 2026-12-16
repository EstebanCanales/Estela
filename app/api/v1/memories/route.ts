import { listMemories, remember, type Kind } from "@/lib/memory";
import { body, fail, json, withUser } from "@/lib/http";

const KINDS = ["dato", "preferencia", "decision", "proyecto", "persona"];

export async function GET() {
  return withUser(async (u) => json({ memories: await listMemories(u.id) }));
}

// Guarda un recuerdo suelto, sin pasar por una sesión.
export async function POST(req: Request) {
  return withUser(async (u) => {
    const { text = "", kind = "dato", source = "API" } = await body(req);
    const t = String(text).trim();
    if (t.length < 3) return fail("El recuerdo está vacío.");
    const [o] = await remember(u.id, [{ text: t.slice(0, 280), kind: (KINDS.includes(kind) ? kind : "dato") as Kind }], String(source).slice(0, 40));
    return json({ memory: o.memory, action: o.action, previous: o.previous }, 201);
  });
}
