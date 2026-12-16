"use client";
import { Dialog } from "@/components/ui/dialog";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { api, ago, KIND_LABEL, type Memory } from "./api";
import { KindBadge, Source, changed } from "./bits";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Card, CardFooter, CardHeader } from "@/components/ui/card";
import { Loading, Skeleton } from "@/components/ui/skeleton";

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
  if (!d)
    return (
      <Loading label="Cargando la sesión">
        <Skeleton width={180} height={14} />
        <Skeleton width="60%" height={44} style={{ marginTop: 28 }} />
        <Skeleton width="40%" height={14} style={{ marginTop: 18 }} />
        <Skeleton height={320} radius={22} style={{ marginTop: 40 }} />
      </Loading>
    );
  const s = d.session;
  const used = new Set(lines.map((l) => l.mem?.id).filter(Boolean));

  return (
    <>
      <Breadcrumb
        items={[
          { label: "Sesiones", href: "/app/sesiones", onClick: (e) => { e.preventDefault(); router.push("/app/sesiones"); } },
          { label: s.title },
        ]}
      />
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
          <ul className="ea-left-list">
            {d.memories.map((m) => (
              <Card key={m.id} as="li" interactive className={used.has(m.id) ? "" : "is-quiet"}>
                <CardHeader
                  titleAs="p"
                  title={<Link href={`/app?m=${m.id}`}>{m.text}</Link>}
                  description={`${m.history.length ? `Corregido ${ago(m.updatedAt)}` : `Guardado ${ago(m.createdAt)}`}${m.recalls ? ` · usado ${m.recalls} ${m.recalls === 1 ? "vez" : "veces"}` : ""}`}
                >
                  <div className="mt-2"><KindBadge kind={m.kind} /></div>
                </CardHeader>
              </Card>
            ))}
          </ul>

          <Card className="mt-6">
            <CardHeader title="Borrar esta sesión" description="Puedes borrar solo la conversación, o también lo que Estela aprendió de ella." />
            <CardFooter>
              <Button variant="destructive" size="sm" style={{ marginInlineStart: "auto" }} onClick={() => setSure(true)}>Borrar…</Button>
            </CardFooter>
          </Card>
            <Dialog
              open={sure}
              onOpenChange={setSure}
              title="¿Qué quieres borrar?"
              description="La conversación sola deja los recuerdos donde están. Con sus recuerdos, tus IAs también dejan de recibirlos."
              size="sm"
              closeButton
              footer={
                <>
                  <Button variant="secondary" onClick={() => del(false)}>Solo la conversación</Button>
                  <Button variant="destructive" onClick={() => del(true)}>Todo, con sus recuerdos</Button>
                </>
              }
            />
        </aside>
      </div>
    </>
  );
}
