import { read } from "@/lib/store";
import { tokens } from "@/lib/memory";
import { json, withUser } from "@/lib/http";

// El grafo de tu memoria: tú en el centro, tus IAs, tus sesiones y cada recuerdo,
// unidos por de dónde vino y por las palabras que comparten.
export type GraphNode = { id: string; type: "yo" | "ia" | "sesion" | "recuerdo"; label: string; kind?: string; recalls?: number; at?: string; born?: string; source?: string };
export type GraphLink = { source: string; target: string; type: "ia" | "sesion" | "tema" };

export async function GET() {
  return withUser(async (u) => {
    const { memories, sessions } = await read((db) => ({
      memories: db.memories.filter((m) => m.userId === u.id),
      sessions: db.sessions.filter((s) => s.userId === u.id),
    }));
    const nodes: GraphNode[] = [{ id: "yo", type: "yo", label: "Tú" }];
    const links: GraphLink[] = [];
    const ias = new Set<string>();
    for (const m of memories) ias.add(m.source);
    for (const s of sessions) ias.add(s.source);
    for (const name of ias) {
      nodes.push({ id: `ia:${name}`, type: "ia", label: name });
      links.push({ source: "yo", target: `ia:${name}`, type: "ia" });
    }
    for (const s of sessions) {
      nodes.push({ id: s.id, type: "sesion", label: s.title, at: s.createdAt, born: s.createdAt, source: s.source });
      links.push({ source: `ia:${s.source}`, target: s.id, type: "sesion" });
    }
    const sess = new Set(sessions.map((s) => s.id));
    const toks = new Map<string, Set<string>>();
    for (const m of memories) {
      nodes.push({ id: m.id, type: "recuerdo", label: m.text, kind: m.kind, recalls: m.recalls, at: m.updatedAt, born: m.createdAt, source: m.source });
      if (m.sessionId && sess.has(m.sessionId)) links.push({ source: m.sessionId, target: m.id, type: "sesion" });
      else links.push({ source: `ia:${m.source}`, target: m.id, type: "ia" });
      toks.set(m.id, new Set(tokens(m.text)));
    }
    // Recuerdos que hablan de lo mismo: comparten palabras poco comunes. Cada recuerdo
    // se une solo con sus tres vecinos más cercanos, para que el grafo no sea una maraña.
    const df = new Map<string, number>();
    for (const t of toks.values()) for (const w of t) df.set(w, (df.get(w) || 0) + 1);
    const best = new Map<string, { id: string; s: number }[]>();
    for (let i = 0; i < memories.length; i++) {
      for (let j = i + 1; j < memories.length; j++) {
        const a = toks.get(memories[i].id)!, b = toks.get(memories[j].id)!;
        let sc = 0;
        for (const t of a) if (t.length > 3 && b.has(t)) sc += 1 / (df.get(t) || 1);
        if (sc < 0.2) continue;
        for (const [x, y] of [[memories[i].id, memories[j].id], [memories[j].id, memories[i].id]]) {
          const l = best.get(x) || [];
          l.push({ id: y, s: sc });
          best.set(x, l);
        }
      }
    }
    const seen = new Set<string>();
    for (const [x, l] of best) {
      for (const { id: y } of l.sort((p, q) => q.s - p.s).slice(0, 3)) {
        const k = x < y ? `${x}|${y}` : `${y}|${x}`;
        if (seen.has(k)) continue;
        seen.add(k);
        links.push({ source: x, target: y, type: "tema" });
      }
    }
    return json({ nodes, links });
  });
}
