"use client";
import { Dialog } from "@/components/ui/dialog";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { api, ago, KIND_LABEL, type Memory } from "./api";
import { Source, changed } from "./bits";

type Data = { session: { id: string; title: string; source: string; text: string; createdAt: string; memoryIds: string[] }; memories: Memory[] };
const MINE = /^\s*(usuario|user|yo|human|humano|cliente)\s*:/i;
const words = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length > 3);

/** Qué recuerdo salió de esta línea, si salió alguno. */
function source(line: string, memories: Memory[]) {
  const L = new Set(words(line));
  let best: Memory | null = null, score = 0;
  for (const m of memories) {
    for (const t of [m.text, ...m.history.map((h) => h.text)]) {
      const w = words(t);
      if (!w.length) continue;
      const s = w.filter((x) => L.has(x)).length / w.length;
      if (s > score) { score = s; best = m; }
    }
  }
  return score >= 0.5 ? best : null;
}

export default function SessionDetail({ id }: { id: string }) {
  const router = useRouter();
  const [d, setD] = useState<Data | null>(null);
  const [err, setErr] = useState("");
  const [sure, setSure] = useState(false);
  useEffect(() => {
    api<Data>(`/api/v1/sessions/${id}`).then(setD).catch((e) => setErr(e.message));
  }, [id]);

  const lines = useMemo(() => {
    if (!d) return [];
    return d.session.text.split("\n").filter((l) => l.trim()).map((l) => {
      const m = l.match(/^\s*([^:]{1,24}):\s*(.*)$/);
      const who = m ? m[1].trim() : "";
      const text = m ? m[2] : l;
      const mine = MINE.test(l) || !m;
      return { who, text, mine, mem: mine ? source(text, d.memories) : null };
    });
  }, [d]);

  async function del(also: boolean) {
    await api(`/api/v1/sessions/${id}${also ? "?recuerdos=1" : ""}`, { method: "DELETE" });
    changed();
    router.push("/app/sesiones");
  }

  if (err) return <p className="ea-err">{err} <Link href="/app/sesiones" className="ea-link">Volver</Link></p>;
  if (!d) return <p className="text-[var(--dim)]">Cargando…</p>;
  const s = d.session;
  const used = new Set(lines.map((l) => l.mem?.id).filter(Boolean));

  return (
    <>
      <Link href="/app/sesiones" className="ea-link">← Sesiones</Link>
      <div className="mt-6 flex items-center gap-3 text-[14px] text-[var(--mute)]">
        <Source name={s.source} size={30} />
        <span>{s.source} · {new Date(s.createdAt).toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" })}</span>
      </div>
      <h1 className="ea-h1 mt-4 !text-[clamp(34px,4vw,54px)]">{s.title}</h1>
      <p className="ea-sub">
        {d.memories.length ? `Dejó ${d.memories.length} ${d.memories.length === 1 ? "recuerdo" : "recuerdos"}. Las líneas que Estela guardó están marcadas.` : "Esta conversación no dejó recuerdos."}
      </p>

      <div className="ea-split">
        <section className="ea-chat ea-glass">
          {lines.map((l, i) => (
            <div key={i} className={`ea-msg ${l.mine ? "is-mine" : ""} ${l.mem ? "is-kept" : ""}`}>
              {l.who && <small>{l.who}</small>}
              <p>{l.text}</p>
              {l.mem && (
                <Link href={`/app?m=${l.mem.id}`} className="ea-msg__kept">
                  <span className={`ea-dot ea-dot--${l.mem.kind}`} /> Guardado como {KIND_LABEL[l.mem.kind].toLowerCase()}
                </Link>
              )}
            </div>
          ))}
        </section>

        <aside>
          <div className="ea-kick mb-4">Lo que dejó</div>
          <div className="flex flex-col gap-2">
            {d.memories.map((m) => (
              <Link key={m.id} href={`/app?m=${m.id}`} className={`ea-left ea-glass ${used.has(m.id) ? "" : "is-quiet"}`}>
                <span className={`ea-tag ea-tag--${m.kind}`}><b />{KIND_LABEL[m.kind]}</span>
                <p>{m.text}</p>
                <small>{m.history.length ? `Corregido ${ago(m.updatedAt)}` : `Guardado ${ago(m.createdAt)}`}{m.recalls ? ` · usado ${m.recalls} ${m.recalls === 1 ? "vez" : "veces"}` : ""}</small>
              </Link>
            ))}
          </div>

          <div className="ea-glass mt-6 p-5">
            <div className="ea-h3 !text-[17px]">Borrar esta sesión</div>
            <p className="mt-2 text-[14px] text-[var(--mute)]">Puedes borrar solo la conversación, o también lo que Estela aprendió de ella.</p>
            <button className="ea-btn ea-btn--quiet ea-btn--danger mt-3 !px-0" onClick={() => setSure(true)}>Borrar…</button>
            <Dialog
              open={sure}
              onOpenChange={setSure}
              title="¿Qué quieres borrar?"
              description="La conversación sola deja los recuerdos donde están. Con sus recuerdos, tus IAs también dejan de recibirlos."
              size="sm"
              closeButton
              footer={
                <>
                  <button className="ea-btn" onClick={() => del(false)}>Solo la conversación</button>
                  <button className="ea-btn ea-btn--danger-on" onClick={() => del(true)}>Todo, con sus recuerdos</button>
                </>
              }
            />
          </div>
        </aside>
      </div>
    </>
  );
}
