"use client";
import { AlertDialog } from "@/components/ui/dialog";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, ago, KIND_LABEL, type Memory } from "./api";
import { Source, changed } from "./bits";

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
              <span className={`ea-tag ea-tag--${m.kind}`}><b />{KIND_LABEL[m.kind]}</span>
              <button className="ea-btn ea-btn--quiet" onClick={onClose} aria-label="Cerrar">Cerrar</button>
            </div>

            {edit === null ? (
              <p className="ea-drawer__text">{m.text}</p>
            ) : (
              <textarea className="ea-area !mt-6 !min-h-[120px] !font-sans !text-[17px]" value={edit} onChange={(e) => setEdit(e.target.value)} autoFocus />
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
                <div className="ea-kick mb-4">Cómo cambió</div>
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
                <button className="ea-btn" onClick={() => setEdit(m.text)}>Corregir</button>
              ) : (
                <>
                  <button className="gx-chrome" onClick={save}>Guardar</button>
                  <button className="ea-btn ea-btn--quiet" onClick={() => setEdit(null)}>Cancelar</button>
                </>
              )}
              <AlertDialog
                trigger={<button className="ea-btn ea-btn--quiet ea-btn--danger">Olvidar</button>}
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
