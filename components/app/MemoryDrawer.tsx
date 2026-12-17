"use client";
import { AlertDialog } from "@/components/ui/dialog";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, ago, errMsg, type Memory } from "./api";
import { KindBadge, Source, changed } from "./bits";
import { Button } from "@/components/ui/button";
import { TextArea } from "@/components/ui/text-area";
import { IcArrowRight, IcClose } from "./icons";

const date = (iso: string) => new Date(iso).toLocaleDateString("es", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

/** El detalle de un recuerdo: de dónde vino, cuántas veces lo usaron y cómo cambió. */
export default function MemoryDrawer({ memory, onClose, onChange }: { memory: Memory | null; onClose: () => void; onChange: () => void }) {
  // Escape cierra el detalle solo mientras está abierto y no hay un diálogo encima.
  const isOpen = !!memory;
  useEffect(() => {
    if (!isOpen) return;
    const k = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (document.querySelector("dialog[open], .ea-pal")) return;
      onClose();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [isOpen, onClose]);

  return (
    <div className={`ea-drawer ${memory ? "is-open" : ""}`} aria-hidden={!memory}>
      <div className="ea-drawer__veil" onClick={onClose} />
      <aside className="ea-drawer__panel" role="dialog" aria-label="Detalle del recuerdo">
        {memory && <Body key={memory.id} m={memory} onClose={onClose} onChange={onChange} />}
      </aside>
    </div>
  );
}

function Body({ m, onClose, onChange }: { m: Memory; onClose: () => void; onChange: () => void }) {
  const [edit, setEdit] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [delErr, setDelErr] = useState("");
  const [busy, setBusy] = useState(false);
  const memory = m;
  const short = edit !== null && edit.trim().length < 3;

  async function save() {
    if (!memory || edit === null || short || busy) return;
    setErr("");
    setBusy(true);
    try {
      await api(`/api/v1/memories/${memory.id}`, { method: "PATCH", json: { text: edit } });
      setEdit(null);
      onChange();
      changed();
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  }
  // Si falla, el error queda en el diálogo y el diálogo sigue abierto.
  async function del() {
    if (!memory) return;
    setDelErr("");
    try {
      await api(`/api/v1/memories/${memory.id}`, { method: "DELETE" });
    } catch (e) {
      setDelErr(errMsg(e));
      throw e;
    }
    onClose();
    onChange();
    changed();
  }

  return (
    <>
      <header className="ea-drawer__head">
        <span className="ea-drawer__ttl">
          <b>Recuerdo</b>
          <KindBadge kind={m.kind} />
        </span>
        <button type="button" className="ea-ibtn" onClick={onClose} aria-label="Cerrar" title="Cerrar"><IcClose /></button>
      </header>

      {edit === null ? (
        <p className="ea-drawer__text">{m.text}</p>
      ) : (
        <div className="ea-drawer__edit">
          <TextArea
            label="Corregir el recuerdo"
            value={edit}
            onChange={(e) => setEdit(e.target.value)}
            minRows={3}
            maxRows={8}
            onSubmitShortcut={save}
            autoFocus
            hint={short ? "Escribe al menos 3 letras para guardarlo." : undefined}
            error={err || undefined}
          />
        </div>
      )}

      <dl className="ea-drawer__facts">
        <div><dt>Viene de</dt><dd><Source name={m.source} size={18} />{m.source}</dd></div>
        <div><dt>Lo usaron tus IAs</dt><dd>{m.recalls ? `${m.recalls} ${m.recalls === 1 ? "vez" : "veces"}` : "Todavía no"}</dd></div>
        <div><dt>Guardado</dt><dd>{date(m.createdAt)}</dd></div>
        <div><dt>{m.history.length ? "Corregido" : "Última vez"}</dt><dd>{ago(m.updatedAt)}{m.history.length > 1 ? ` · ${m.history.length} veces` : ""}</dd></div>
        <div><dt>ID</dt><dd className="ea-drawer__id" title={m.id}>{m.id}</dd></div>
      </dl>

      {m.sessionId && (
        <Link href={`/app/sesiones/${m.sessionId}`} className="ea-drawer__link">
          <span>Ver la conversación de donde salió</span>
          <IcArrowRight size={14} />
        </Link>
      )}

      {m.history.length > 0 && (
        <section className="ea-drawer__hist">
          <h3>Cómo cambió</h3>
          <ol className="ea-versions">
            <li className="is-now"><p>{m.text}</p><small>Ahora · {m.source}</small></li>
            {m.history.map((h, i) => (
              <li key={i}><p><s>{h.text}</s></p><small>{ago(h.at)} · {h.source}</small></li>
            ))}
          </ol>
        </section>
      )}

      <footer className="ea-drawer__acts">
        {edit === null ? (
          <Button variant="secondary" size="sm" onClick={() => setEdit(m.text)}>Corregir</Button>
        ) : (
          <>
            <Button variant="secondary" size="sm" onClick={() => { setEdit(null); setErr(""); }}>Cancelar</Button>
            <Button size="sm" onClick={save} loading={busy} disabled={short} title={short ? "Escribe al menos 3 letras" : undefined}>Guardar</Button>
          </>
        )}
        <AlertDialog
          trigger={<Button variant="ghost" size="sm" className="ea-push-end">Olvidar</Button>}
          title="¿Olvidar este recuerdo?"
          description="Tus IAs dejan de recibirlo desde ya. Su historial se borra con él y no se puede deshacer."
          confirmLabel="Olvidar recuerdo"
          cancelLabel="Dejarlo"
          danger
          onConfirm={del}
          onCancel={() => setDelErr("")}
        >
          {delErr && <p className="ea-err" role="alert">{delErr}</p>}
        </AlertDialog>
      </footer>
    </>
  );
}
