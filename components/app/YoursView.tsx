"use client";
import { useState } from "react";
import { api } from "./api";
import { PageHead, Panel, changed, useStats } from "./bits";
import { AlertDialog } from "@/components/ui/dialog";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";

export default function YoursView({ name, email }: { name: string; email: string }) {
  const stats = useStats();
  const [typed, setTyped] = useState("");
  const [done, setDone] = useState<number | null>(null);
  const [err, setErr] = useState("");

  async function wipe() {
    if (typed !== "BORRAR") throw new Error("Escribe BORRAR");
    setErr("");
    try {
      const r = await api<{ deleted: number }>("/api/v1/memories", { method: "DELETE", json: { confirm: typed } });
      setDone(r.deleted);
      setTyped("");
      changed();
    } catch (e: any) {
      setErr(e.message);
    }
  }

  return (
    <>
      <PageHead title="Tu memoria" desc="Llévatela cuando quieras, en un archivo que entiende cualquier IA, o bórrala entera." />

      <div className="ea-stack">
        <Panel title="Cuenta" flush>
          <div className="ea-set">
            <div><h3>Perfil</h3><p>Con este correo entras a Estela.</p></div>
            <div className="ea-set__acts"><Avatar name={name} size={32} /><span className="text-[13.5px]"><b className="block font-medium text-[var(--t1)]">{name}</b><span className="text-[var(--t3)]">{email}</span></span></div>
          </div>
          <div className="ea-set">
            <div><h3>Lo que tienes</h3><p>Todo lo que tus IAs saben de ti.</p></div>
            <div className="ea-set__acts ea-mono text-[13px] text-[var(--t2)]">{stats ? `${stats.memories} recuerdos · ${stats.sessions} sesiones · ${stats.keys} llaves · ${stats.corrected} corregidos` : "…"}</div>
          </div>
        </Panel>

        <Panel title="Exportar" flush>
          <div className="ea-set">
            <div><h3>Markdown</h3><p>Para leerla o pegarla en otra IA.</p></div>
            <div className="ea-set__acts"><Button variant="secondary" size="sm" onClick={() => (location.href = "/api/v1/export?formato=md")}>Descargar .md</Button></div>
          </div>
          <div className="ea-set">
            <div><h3>JSON</h3><p>Con todo el detalle: fuentes, fechas e historial.</p></div>
            <div className="ea-set__acts"><Button variant="secondary" size="sm" onClick={() => (location.href = "/api/v1/export")}>Descargar .json</Button></div>
          </div>
        </Panel>

        <Panel title="Zona de peligro" className="ea-panel--danger" flush>
          <div className="ea-set">
            <div>
              <h3>Borrar toda mi memoria</h3>
              <p>Se van recuerdos, sesiones y actividad. Tu cuenta y tus llaves se quedan. No se puede deshacer.</p>
              {done !== null && <p className="!text-[var(--t1)] mt-2">Listo. Borraste {done} recuerdos. Tu memoria está vacía.</p>}
              {err && <p className="ea-err mt-2">{err}</p>}
            </div>
            <div className="ea-set__acts">
              <AlertDialog
                trigger={<Button variant="destructive" size="sm">Borrar todo</Button>}
                title="¿Borrar toda tu memoria?"
                description={`Se van ${stats?.memories ?? 0} recuerdos, ${stats?.sessions ?? 0} sesiones y toda la actividad. No se puede deshacer.`}
                confirmLabel="Borrar todo"
                cancelLabel="Dejarla"
                danger
                onConfirm={wipe}
                onCancel={() => setTyped("")}
              >
                <TextField
                  label="Escribe BORRAR para confirmar"
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  autoComplete="off"
                  error={typed && !"BORRAR".startsWith(typed) ? "Tiene que decir BORRAR, en mayúsculas." : undefined}
                />
              </AlertDialog>
            </div>
          </div>
        </Panel>
      </div>
    </>
  );
}
