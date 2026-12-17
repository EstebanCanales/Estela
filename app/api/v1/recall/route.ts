import { recall } from "@/lib/memory";
import { fail, json, withUser } from "@/lib/http";

// GET /api/v1/recall?q=...&limit=5 → los recuerdos que mejor responden.
export async function GET(req: Request) {
  return withUser(async (u) => {
    const url = new URL(req.url);
    const q = (url.searchParams.get("q") || "").trim();
    if (!q) return fail("Falta la pregunta en ?q=");
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 6, 1), 20);
    // peek=1 mira sin contar la consulta; solo desde la app.
    const peek = u.kind === "web" && url.searchParams.get("peek") === "1";
    const hits = await recall(u.id, q, limit, u.via, peek);
    return json({
      query: q,
      memories: hits.map((h) => ({ id: h.memory.id, text: h.memory.text, kind: h.memory.kind, source: h.memory.source, updatedAt: h.memory.updatedAt, score: h.score })),
    });
  });
}
