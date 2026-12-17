"use client";
import "./v16-pages.css";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, errMsg, plural, KIND_LABEL, type Memory } from "./api";
import { PageHead, Panel, changed, useStats } from "./bits";
import { AlertDialog } from "@/components/ui/dialog";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";

export default function YoursView({ name, email }: { name: string; email: string }) {
  const stats = useStats();
  const router = useRouter();
  const [typed, setTyped] = useState("");
  const [done, setDone] = useState<number | null>(null);
  const [err, setErr] = useState("");

  // Si falla, el error se ve dentro del diálogo y el diálogo sigue abierto para intentar otra vez.
  async function wipe() {
    if (typed !== "BORRAR") throw new Error("Escribe BORRAR");
    setErr("");
    try {
      const r = await api<{ deleted: number }>("/api/v1/memories", { method: "DELETE", json: { confirm: typed } });
      setDone(r.deleted);
      setTyped("");
      changed();
    } catch (e) {
      setErr(errMsg(e));
      throw e;
    }
  }

  async function out() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.replace("/");
    router.refresh();
  }

  const kinds = (Object.keys(KIND_LABEL) as Memory["kind"][])
    .map((k) => ({ k, n: stats?.byKind?.[k] ?? 0 }))
    .sort((a, b) => b.n - a.n);
  const most = Math.max(1, ...kinds.map((x) => x.n));

  return (
    <>
      <PageHead title="Tu memoria" desc="Llévatela cuando quieras, en un archivo que entiende cualquier IA, o bórrala entera." />

      <div className="ea-yx">
        <div className="ea-yx__col">
          <Panel title="Cuenta" flush>
            <div className="ea-set">
              <div><h3>Perfil</h3><p>Con este correo entras a Estela.</p></div>
              <div className="ea-set__acts ea-yx__me"><Avatar name={name} size={32} /><span><b>{name}</b><span>{email}</span></span></div>
            </div>
            <div className="ea-set">
              <div><h3>Sesión</h3><p>Sales de Estela en este navegador. Tus IAs siguen conectadas con sus llaves.</p></div>
              <div className="ea-set__acts"><Button variant="secondary" size="sm" onClick={out}>Cerrar sesión</Button></div>
            </div>
            <dl className="ea-yx__figs" aria-label="Lo que tus IAs saben de ti">
              {[
                [stats?.memories, "recuerdo", "recuerdos"],
                [stats?.sessions, "sesión", "sesiones"],
                [stats?.keys, "llave", "llaves"],
                [stats?.corrected, "corregido", "corregidos"],
              ].map(([k, one, many]) => (
                <div key={many as string}>
                  <dt>{k === 1 ? one : many}</dt>
                  <dd>{k ?? "…"}</dd>
                </div>
              ))}
            </dl>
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
        </div>

        <div className="ea-yx__col">
          <Panel title="Qué guarda" actions={<span className="ea-yx__total">{stats ? `${stats.memories} en total` : ""}</span>} flush>
            <ul className="ea-yx__kinds" aria-label="Recuerdos por tipo">
              {kinds.map(({ k, n }) => (
                <li key={k}>
                  <span className="ea-yx__kind"><i className={`ea-dot ea-dot--${k}`} aria-hidden="true" />{KIND_LABEL[k]}</span>
                  <span className="ea-yx__bar" aria-hidden="true"><i style={{ width: `${(n / most) * 100}%` }} /></span>
                  <em>{stats ? n : "…"}</em>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Zona de peligro" className="ea-panel--danger ea-yx__danger" flush>
            <div className="ea-set">
              <div>
                <h3>Borrar toda mi memoria</h3>
                <p>Se van recuerdos, sesiones y actividad. Tu cuenta y tus llaves se quedan. No se puede deshacer.</p>
                {done !== null && <p className="ea-yx__done">Listo. Borraste {done} {done === 1 ? "recuerdo" : "recuerdos"}. Tu memoria está vacía.</p>}
              </div>
              <div className="ea-set__acts">
                <AlertDialog
                  trigger={<Button variant="destructive" size="sm">Borrar todo</Button>}
                  title="¿Borrar toda tu memoria?"
                  description={`Se van ${plural(stats?.memories ?? 0, "recuerdo", "recuerdos")}, ${plural(stats?.sessions ?? 0, "sesión", "sesiones")} y toda la actividad. No se puede deshacer.`}
                  confirmLabel="Borrar todo"
                  cancelLabel="Dejarla"
                  danger
                  onConfirm={wipe}
                  confirmDisabled={typed !== "BORRAR"}
                  onCancel={() => { setTyped(""); setErr(""); }}
                >
                  <TextField
                    label="Escribe BORRAR para confirmar"
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    autoComplete="off"
                    error={typed && !"BORRAR".startsWith(typed) ? "Tiene que decir BORRAR, en mayúsculas." : undefined}
                  />
                  {err && <p className="ea-err mt-2" role="alert">{err}</p>}
                </AlertDialog>
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
