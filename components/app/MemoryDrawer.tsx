"use client";
import { AlertDialog } from "@/components/ui/dialog";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, ago, type Memory } from "./api";
import { KindBadge, Source, changed } from "./bits";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { TextArea } from "@/components/ui/text-area";
import { Cancel01Icon } from "@hugeicons/core-free-icons";

const date = (iso: string) => new Date(iso).toLocaleDateString("es", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

/** El detalle de un recuerdo: de dónde vino, cuántas veces lo usaron y cómo cambió. */
export default function MemoryDrawer({ memory, onClose, onChange }: { memory: Memory | null; onClose: () => void; onChange: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  return (
    <div className={`ea-drawer ${memory ? "is-open" : ""}`} aria-hidden={!memory}>
      <div className="ea-drawer__veil" onClick={onClose} />
      <aside className="ea-drawer__panel ea-glass" role="dialog" aria-label="Detalle del recuerdo">
        {memory && <Body key={memory.id} m={memory} onClose={onClose} onChange={onChange} />}
      </aside>
    </div>
  );
}

function Body({ m, onClose, onChange }: { m: Memory; onClose: () => void; onChange: () => void }) {
  const [edit, setEdit] = useState<string | null>(null);
  const memory = m;

  async function save() {
    if (!memory || !edit || edit.trim().length < 3) return;
    await api(`/api/v1/memories/${memory.id}`, { method: "PATCH", json: { text: edit } });
    setEdit(null);
    onChange();
    changed();
  }
  async function del() {
    if (!memory) return;
    await api(`/api/v1/memories/${memory.id}`, { method: "DELETE" });
    onClose();
    onChange();
    changed();
  }

  return (
          <>
            <div className="flex items-center justify-between">
              <KindBadge kind={m.kind} />
              <IconButton icon={Cancel01Icon} label="Cerrar" onClick={onClose} />
            </div>

            {edit === null ? (
              <p className="ea-drawer__text">{m.text}</p>
            ) : (
              <div className="mt-6">
                <TextArea label="Corregir el recuerdo" value={edit} onChange={(e) => setEdit(e.target.value)} minRows={3} maxRows={8} onSubmitShortcut={save} autoFocus />
              </div>
            )}

            <dl className="ea-facts">
              <div><dt>Viene de</dt><dd className="flex items-center gap-2"><Source name={m.source} size={22} />{m.source}</dd></div>
              <div><dt>Lo usaron tus IAs</dt><dd>{m.recalls ? `${m.recalls} ${m.recalls === 1 ? "vez" : "veces"}` : "Todavía no"}</dd></div>
              <div><dt>Guardado</dt><dd>{date(m.createdAt)}</dd></div>
              <div><dt>Última vez</dt><dd>{ago(m.updatedAt)}</dd></div>
            </dl>

            {m.sessionId && (
              <Link href={`/app/sesiones/${m.sessionId}`} className="ea-link mt-5 inline-block">Ver la conversación de donde salió →</Link>
            )}

            {m.history.length > 0 && (
              <section className="mt-8">
                <h3 className="mb-3 text-[12px] font-medium text-[var(--t3)]">Cómo cambió</h3>
                <ol className="ea-versions">
                  <li className="is-now"><p>{m.text}</p><small>Ahora · {m.source}</small></li>
                  {m.history.map((h, i) => (
                    <li key={i}><p><s>{h.text}</s></p><small>{ago(h.at)} · {h.source}</small></li>
                  ))}
                </ol>
              </section>
            )}

            <div className="ea-drawer__acts">
              {edit === null ? (
                <Button variant="secondary" onClick={() => setEdit(m.text)}>Corregir</Button>
              ) : (
                <>
                  <Button onClick={save} disabled={!edit.trim()}>Guardar</Button>
                  <Button variant="ghost" onClick={() => setEdit(null)}>Cancelar</Button>
                </>
              )}
              <AlertDialog
                trigger={<Button variant="ghost" className="ea-push-end">Olvidar</Button>}
                title="¿Olvidar este recuerdo?"
                description="Tus IAs dejan de recibirlo desde ya. Su historial se borra con él y no se puede deshacer."
                confirmLabel="Olvidar recuerdo"
                cancelLabel="Dejarlo"
                danger
                onConfirm={del}
              />
            </div>
          </>
  );
}
