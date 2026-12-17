import { read } from "@/lib/store";
import { withUser } from "@/lib/http";

const LABEL: Record<string, string> = { dato: "Datos", preferencia: "Preferencias", decision: "Decisiones", proyecto: "Proyectos", persona: "Personas" };

// GET /api/v1/export?formato=md|json → todo lo que Estela sabe de ti, para llevártelo.
export async function GET(req: Request) {
  return withUser(async (u) => {
    const md = new URL(req.url).searchParams.get("formato") === "md";
    const data = await read((db) => ({
      cuenta: { nombre: u.name, correo: u.email },
      exportado: new Date().toISOString(),
      recuerdos: db.memories.filter((m) => m.userId === u.id).map((m) => { const c = { ...m } as Partial<typeof m>; delete c.userId; return c; }),
      sesiones: db.sessions.filter((s) => s.userId === u.id).map((s) => { const c = { ...s } as Partial<typeof s>; delete c.userId; return c; }),
    }));
    const day = data.exportado.slice(0, 10);
    if (!md) {
      return new Response(JSON.stringify(data, null, 2), {
        headers: { "content-type": "application/json; charset=utf-8", "content-disposition": `attachment; filename="estela-${day}.json"` },
      });
    }
    // El texto va en una sola línea y sin marcas de Markdown al inicio, para que un
    // recuerdo no pueda abrir un título o una lista nueva en el documento.
    const md1 = (t: string) => String(t ?? "").replace(/\s+/g, " ").trim().replace(/^([#>*+\-=|`~])/, "\\$1").replace(/^(\d+)([.)])/, "$1\\$2");
    let out = `# Lo que Estela sabe de ${md1(u.name)}\n\nExportado el ${day}. ${data.recuerdos.length} recuerdos, ${data.sesiones.length} sesiones.\n`;
    for (const k of Object.keys(LABEL)) {
      const list = data.recuerdos.filter((m) => m.kind === k);
      if (!list.length) continue;
      out += `\n## ${LABEL[k]}\n\n` + list.map((m) => `- ${md1(m.text!)}  _(${md1(m.source!).replace(/[_*]/g, "\\$&")}, ${(m.updatedAt || "").slice(0, 10)})_`).join("\n") + "\n";
    }
    return new Response(out, {
      headers: { "content-type": "text/markdown; charset=utf-8", "content-disposition": `attachment; filename="estela-${day}.md"` },
    });
  });
}
