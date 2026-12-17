import { read } from "@/lib/store";
import { json, withUser } from "@/lib/http";

// GET /api/v1/activity?limit=80 → lo último que pasó en tu memoria, lo más nuevo primero.
export async function GET(req: Request) {
  return withUser(async (u) => {
    const limit = Math.min(Math.max(Number(new URL(req.url).searchParams.get("limit")) || 80, 1), 400);
    const events = await read((db) => {
      const mine = new Map(db.memories.filter((m) => m.userId === u.id).map((m) => [m.id, m]));
      return db.events.filter((e) => e.userId === u.id).slice(-limit).reverse().map((e) => ({
        id: e.id, at: e.at, type: e.type, via: e.via, text: e.text, ref: e.ref, n: e.n, ms: e.ms,
        // Lo que devolvió una consulta, tal como sigue hoy (lo que ya se olvidó no sale).
        hits: e.hits?.map((h) => mine.get(h)).filter(Boolean).map((m) => ({ id: m!.id, text: m!.text, kind: m!.kind })),
      }));
    });
    // ?tz=<minutos> es el getTimezoneOffset() del navegador (Costa Rica: 360). Sin él, los
    // días se cuentan en UTC como antes.
    const tz = Number(new URL(req.url).searchParams.get("tz"));
    const shift = Number.isFinite(tz) && Math.abs(tz) <= 14 * 60 ? tz * 60_000 : 0;
    const dayOf = (iso: string) => new Date(Date.parse(iso) - shift).toISOString().slice(0, 10);
    const days = await read((db) => {
      // Cuántas cosas pasaron por día, los últimos 35 días.
      const out: Record<string, number> = {};
      const since = Date.now() - 35 * 864e5;
      for (const e of db.events) {
        if (e.userId !== u.id || Date.parse(e.at) < since) continue;
        const d = dayOf(e.at);
        out[d] = (out[d] || 0) + 1;
      }
      return out;
    });
    return json({ events, days });
  });
}
