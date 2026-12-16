import { read } from "@/lib/store";
import { json, withUser } from "@/lib/http";

// GET /api/v1/activity?limit=80 → lo último que pasó en tu memoria, lo más nuevo primero.
export async function GET(req: Request) {
  return withUser(async (u) => {
    const limit = Math.min(Math.max(Number(new URL(req.url).searchParams.get("limit")) || 80, 1), 400);
    const events = await read((db) => db.events.filter((e) => e.userId === u.id).slice(-limit).reverse().map((e) => ({ id: e.id, at: e.at, type: e.type, via: e.via, text: e.text, ref: e.ref, n: e.n })));
    const days = await read((db) => {
      // Cuántas cosas pasaron por día, los últimos 35 días.
      const out: Record<string, number> = {};
      const since = Date.now() - 35 * 864e5;
      for (const e of db.events) if (e.userId === u.id && Date.parse(e.at) >= since) out[e.at.slice(0, 10)] = (out[e.at.slice(0, 10)] || 0) + 1;
      return out;
    });
    return json({ events, days });
  });
}
