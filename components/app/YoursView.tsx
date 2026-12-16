"use client";
import Illo from "@/components/landing/Illo";
import { useState } from "react";
import { api } from "./api";
import { changed, useStats } from "./bits";

export default function YoursView({ name, email }: { name: string; email: string }) {
  const stats = useStats();
  const [typed, setTyped] = useState("");
  const [done, setDone] = useState<number | null>(null);
  const [err, setErr] = useState("");

  async function wipe() {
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
      <div className="ea-hero">
        <div>
          <div className="ea-kick">Tu memoria</div>
          <h1 className="ea-h1 mt-3">Es tuya, <em>siempre.</em></h1>
          <p className="ea-sub">Llévatela cuando quieras, en un archivo que entiende cualquier IA. O bórrala entera, sin dejar rastro.</p>
        </div>
        <Illo name="record-drawers" base="/illos/" label="Un archivero con todos tus recuerdos" className="ea-hero__illo" />
      </div>

      <div className="ea-yours">
        <section className="ea-glass p-6 sm:p-7">
          <h2 className="ea-h3">Llévatela</h2>
          <p className="mt-2 text-[15px] text-[var(--mute)]">
            {stats ? `${stats.memories} recuerdos y ${stats.sessions} sesiones.` : "Todo lo que Estela sabe de ti."} En Markdown para leerla o pegarla en otra IA, o en JSON con todo el detalle.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <a className="gx-chrome" href="/api/v1/export?formato=md" download>Descargar Markdown</a>
            <a className="ea-btn" href="/api/v1/export" download>Descargar JSON</a>
          </div>
        </section>

        <section className="ea-glass p-6 sm:p-7">
          <h2 className="ea-h3">Tu cuenta</h2>
          <dl className="ea-facts !mt-5">
            <div><dt>Nombre</dt><dd>{name}</dd></div>
            <div><dt>Correo</dt><dd className="truncate">{email}</dd></div>
            <div><dt>Llaves activas</dt><dd>{stats?.keys ?? "…"}</dd></div>
            <div><dt>Corregidos</dt><dd>{stats ? `${stats.corrected} ${stats.corrected === 1 ? "recuerdo" : "recuerdos"}` : "…"}</dd></div>
          </dl>
        </section>

        <section className="ea-glass ea-danger p-6 sm:p-7 md:col-span-2">
          <h2 className="ea-h3">Borrar todo</h2>
          <p className="mt-2 max-w-[60ch] text-[15px] text-[var(--mute)]">
            Borra todos tus recuerdos, sesiones y actividad. Tu cuenta y tus llaves se quedan, así que tus IAs pueden empezar de cero. No se puede deshacer.
          </p>
          {done !== null ? (
            <p className="mt-5 text-[15px]">Listo. Borraste {done} recuerdos. Tu memoria está vacía.</p>
          ) : (
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <input className="ea-input sm:!w-72" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Escribe BORRAR para confirmar" aria-label="Confirmación" />
              <button className="ea-btn ea-btn--danger-on" disabled={typed !== "BORRAR"} onClick={wipe}>Borrar toda mi memoria</button>
            </div>
          )}
          {err && <p className="ea-err mt-3">{err}</p>}
        </section>
      </div>
    </>
  );
}
