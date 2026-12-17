"use client";
import "./v16-sessions.css";
import { Dialog } from "@/components/ui/dialog";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { api, ago, errMsg, plural, MINE, KIND_LABEL, type Memory } from "./api";
import { PageHead, Source, changed } from "./bits";
import { Button } from "@/components/ui/button";
import { Loading, Skeleton } from "@/components/ui/skeleton";
import { IcArrowLeft, IcTrash } from "./icons";

type Data = { session: { id: string; title: string; source: string; text: string; createdAt: string; memoryIds: string[] }; memories: Memory[] };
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
  const [deleting, setDeleting] = useState<"sola" | "todo" | null>(null);
  const [delErr, setDelErr] = useState("");
  // El recuerdo bajo el puntero: se marca a la vez en la conversación y en la lista.
  const [hot, setHot] = useState<string | null>(null);
  useEffect(() => {
    api<Data>(`/api/v1/sessions/${id}`).then(setD).catch((e) => setErr(errMsg(e)));
  }, [id]);

  const lines = useMemo(() => {
    if (!d) return [];
    return d.session.text.split("\n").filter((l) => l.trim()).map((l, i, all) => {
      const m = l.match(/^\s*([^:]{1,24}):\s*(.*)$/);
      const who = m ? m[1].trim() : "";
      const text = m ? m[2] : l;
      const mine = MINE.test(l) || !m;
      const prev = i > 0 ? all[i - 1].match(/^\s*([^:]{1,24}):/)?.[1].trim() ?? "" : null;
      return { who, text, mine, first: prev !== who, mem: mine ? source(text, d.memories) : null };
    });
  }, [d]);

  // Un solo borrado a la vez: el segundo clic no manda otro DELETE.
  async function del(also: boolean) {
    if (deleting) return;
    setDeleting(also ? "todo" : "sola");
    setDelErr("");
    try {
      await api(`/api/v1/sessions/${id}${also ? "?recuerdos=1" : ""}`, { method: "DELETE" });
      changed();
      router.push("/app/sesiones");
    } catch (e) {
      setDelErr(errMsg(e));
      setDeleting(null);
    }
  }

  if (err) return <p className="ea-err">{err} <Link href="/app/sesiones" className="ea-link">Volver</Link></p>;
  if (!d)
    return (
      <Loading label="Cargando la sesión" className="sd-loading ea-fill">
        <Skeleton width={280} height={22} />
        <Skeleton width={220} height={12} style={{ marginTop: 10 }} />
        <div className="sd-loading__cols">
          <Skeleton height="100%" radius={10} />
          <Skeleton height="100%" radius={10} />
        </div>
      </Loading>
    );
  const s = d.session;
  const used = new Set(lines.map((l) => l.mem?.id).filter(Boolean));
  const kept = lines.filter((l) => l.mem).length;

  return (
    <>
      <PageHead
        title={s.title}
        desc={
          <span className="sd-meta">
            <Source name={s.source} size={16} />
            <span>{s.source}</span>
            <i aria-hidden="true">·</i>
            <span>{new Date(s.createdAt).toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" })}</span>
            <i aria-hidden="true">·</i>
            <span>{plural(lines.length, "mensaje", "mensajes")}</span>
          </span>
        }
        actions={
          <>
            <Button variant="ghost" size="sm" className="sd-del" icon={<IcTrash size={14} />} onClick={() => setSure(true)}>Borrar…</Button>
            <Button variant="secondary" size="sm" icon={<IcArrowLeft size={14} />} onClick={() => router.push("/app/sesiones")}>Volver</Button>
          </>
        }
      />

      <div className="sd ea-fill">
        <section className="sd-col sd-chat" aria-label="Conversación">
          <header className="sd-col__head">
            <h2>Conversación</h2>
            {kept > 0 && <span><i className="sd-pip" aria-hidden="true" />{kept} {kept === 1 ? "línea guardada" : "líneas guardadas"}</span>}
          </header>
          <div className="sd-log ea-scroll">
            {lines.map((l, i) => (
              <div
                key={i}
                className={`sd-turn${l.mine ? " is-mine" : ""}${l.first ? " is-first" : ""}${l.mem ? " is-kept" : ""}${l.mem && l.mem.id === hot ? " is-hot" : ""}`}
                onMouseEnter={l.mem ? () => setHot(l.mem!.id) : undefined}
                onMouseLeave={l.mem ? () => setHot(null) : undefined}
              >
                {l.first && (
                  <span className="sd-who">
                    {l.mine ? "Tú" : <><Source name={l.who} size={14} />{l.who}</>}
                  </span>
                )}
                <p>{l.text}</p>
                {l.mem && (
                  <Link href={`/app?m=${l.mem.id}`} className="sd-kept">
                    <i className="sd-pip" aria-hidden="true" />Guardado como {KIND_LABEL[l.mem.kind].toLowerCase()}
                  </Link>
                )}
              </div>
            ))}
          </div>
        </section>

        <aside className="sd-col sd-left" aria-label="Lo que dejó">
          <header className="sd-col__head">
            <h2>Lo que dejó</h2>
            <span>{d.memories.length ? plural(d.memories.length, "recuerdo", "recuerdos") : "nada"}</span>
          </header>
          <ul className="sd-mems ea-scroll">
            {d.memories.map((m) => (
              <li key={m.id} className={`${used.has(m.id) ? "" : "is-quiet"}${m.id === hot ? " is-hot" : ""}`} onMouseEnter={() => setHot(m.id)} onMouseLeave={() => setHot(null)}>
                <Link href={`/app?m=${m.id}`} className="sd-mem">
                  <span className="sd-mem__text">{m.text}</span>
                  <span className="sd-mem__meta">
                    <span className="sd-kind"><i className={`ea-dot ea-dot--${m.kind}`} />{KIND_LABEL[m.kind]}</span>
                    <span>{m.history.length ? `Corregido ${ago(m.updatedAt)}` : `Guardado ${ago(m.createdAt)}`}</span>
                    {!!m.recalls && <span>usado {m.recalls} {m.recalls === 1 ? "vez" : "veces"}</span>}
                  </span>
                </Link>
              </li>
            ))}
            {d.memories.length === 0 && <li className="sd-none">Esta conversación no dejó recuerdos.</li>}
          </ul>
        </aside>
      </div>

      <Dialog
        open={sure}
        onOpenChange={(o) => { if (deleting) return; setSure(o); if (!o) setDelErr(""); }}
        title="¿Qué quieres borrar?"
        description="La conversación sola deja los recuerdos donde están. Con sus recuerdos, tus IAs también dejan de recibirlos."
        size="sm"
        closeButton
        footer={
          <>
            <Button variant="secondary" onClick={() => del(false)} loading={deleting === "sola"} disabled={!!deleting && deleting !== "sola"}>Solo la conversación</Button>
            <Button variant="destructive" onClick={() => del(true)} loading={deleting === "todo"} disabled={!!deleting && deleting !== "todo"}>Todo, con sus recuerdos</Button>
          </>
        }
      >
        {delErr && <p className="ea-err" role="alert">{delErr}</p>}
      </Dialog>
    </>
  );
}
