"use client";
import { useState } from "react";
import { api, errMsg, plural, KIND_LABEL, type Memory } from "./api";
import { PageHead, changed, useStats } from "./bits";
import { IcDownload } from "./icons";
import { AlertDialog } from "@/components/ui/dialog";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";

export default function YoursView({ name, email }: { name: string; email: string }) {
  const stats = useStats();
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

  const [leaving, setLeaving] = useState(false);
  async function out() {
    if (leaving) return;
    setLeaving(true);
    await fetch("/api/auth/logout", { method: "POST" }).then((r) => r.text()).catch(() => {});
    // Navegación completa: la portada carga sus videos con rutas relativas y no debe quedar nada de la app en memoria.
    window.location.assign("/");
  }

  const kinds = (Object.keys(KIND_LABEL) as Memory["kind"][])
    .map((k) => ({ k, n: stats?.byKind?.[k] ?? 0 }))
    .sort((a, b) => b.n - a.n);
  const most = Math.max(1, ...kinds.map((x) => x.n));

  return (
    <div className="ea-page">
      <PageHead title="Tu memoria" desc="Llévatela cuando quieras, en un archivo que entiende cualquier IA, o bórrala entera." />

      <div className="ea-body ea-secs">
        <section className="ea-sec" aria-labelledby="yx-cuenta">
          <div className="ea-sec__aside">
            <h2 id="yx-cuenta">Cuenta</h2>
            <p>Con este correo entras a Estela.</p>
          </div>
          <div className="ea-sec__main">
            <div className="ea-row">
              <span className="yx-me"><Avatar name={name} size={32} /><span><b>{name}</b><small>{email}</small></span></span>
              <Button variant="secondary" size="sm" onClick={out} loading={leaving}>Cerrar sesión</Button>
            </div>
            <dl className="yx-figs" aria-label="Lo que tus IAs saben de ti">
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
          </div>
        </section>

        <section className="ea-sec" aria-labelledby="yx-guarda">
          <div className="ea-sec__aside">
            <h2 id="yx-guarda">Qué guarda</h2>
            <p>{stats ? `${plural(stats.memories, "recuerdo", "recuerdos")} en total, por tipo.` : "Por tipo."}</p>
          </div>
          <div className="ea-sec__main">
            <ul className="yx-kinds" aria-label="Recuerdos por tipo">
              {kinds.map(({ k, n }) => (
                <li key={k}>
                  <span className="ea-kind"><i className={`ea-dot ea-dot--${k}`} aria-hidden="true" />{KIND_LABEL[k]}</span>
                  <span className="yx-bar" aria-hidden="true"><i style={{ width: `${(n / most) * 100}%` }} /></span>
                  <em>{stats ? n : "…"}</em>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="ea-sec" aria-labelledby="yx-exportar">
          <div className="ea-sec__aside">
            <h2 id="yx-exportar">Exportar</h2>
            <p>En un archivo que entiende cualquier IA.</p>
          </div>
          <div className="ea-sec__main">
            <div className="ea-row">
              <span><b>Markdown</b><small>Para leerla o pegarla en otra IA.</small></span>
              <Button variant="secondary" size="sm" icon={<IcDownload size={14} />} onClick={() => (location.href = "/api/v1/export?formato=md")}>Descargar .md</Button>
            </div>
            <div className="ea-row">
              <span><b>JSON</b><small>Con todo el detalle: fuentes, fechas e historial.</small></span>
              <Button variant="secondary" size="sm" icon={<IcDownload size={14} />} onClick={() => (location.href = "/api/v1/export")}>Descargar .json</Button>
            </div>
          </div>
        </section>

        <section className="ea-sec ea-sec--danger" aria-labelledby="yx-peligro">
          <div className="ea-sec__aside">
            <h2 id="yx-peligro">Zona de peligro</h2>
            <p>Lo que se borra aquí no vuelve.</p>
          </div>
          <div className="ea-sec__main">
            <div className="yx-danger">
              <div>
                <b>Borrar toda mi memoria</b>
                <p>Se van recuerdos, sesiones y actividad. Tu cuenta y tus llaves se quedan.</p>
                {done !== null && <p className="yx-done" role="status">Listo. Borraste {done} {done === 1 ? "recuerdo" : "recuerdos"}. Tu memoria está vacía.</p>}
              </div>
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
        </section>
      </div>
    </div>
  );
}
