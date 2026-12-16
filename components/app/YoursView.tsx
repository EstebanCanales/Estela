"use client";
import Illo from "@/components/landing/Illo";
import { useState } from "react";
import { api } from "./api";
import { changed, useStats } from "./bits";
import { AlertDialog } from "@/components/ui/dialog";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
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
      <div className="ea-hero">
        <div>
          <div className="ea-kick">Tu memoria</div>
          <h1 className="ea-h1 mt-3">Es tuya, <em>siempre.</em></h1>
          <p className="ea-sub">Llévatela cuando quieras, en un archivo que entiende cualquier IA. O bórrala entera, sin dejar rastro.</p>
        </div>
        <Illo name="record-drawers" base="/illos/" label="Un archivero con todos tus recuerdos" className="ea-hero__illo" />
      </div>

      <div className="ea-yours">
        <Card as="section">
          <CardHeader
            titleAs="h2"
            title="Llévatela"
            description={`${stats ? `${stats.memories} recuerdos y ${stats.sessions} sesiones. ` : ""}En Markdown para leerla o pegarla en otra IA, o en JSON con todo el detalle.`}
          />
          <CardFooter>
            <Button variant="secondary" size="sm" style={{ marginInlineStart: "auto" }} onClick={() => (location.href = "/api/v1/export")}>Descargar JSON</Button>
            <Button size="sm" onClick={() => (location.href = "/api/v1/export?formato=md")}>Descargar Markdown</Button>
          </CardFooter>
        </Card>

        <Card as="section">
          <CardHeader
            titleAs="h2"
            title="Tu cuenta"
            icon={<Avatar name={name} size={40} />}
            description={email}
          />
          <CardContent>
            <dl className="ea-facts !mt-0">
              <div><dt>Llaves activas</dt><dd>{stats?.keys ?? "…"}</dd></div>
              <div><dt>Corregidos</dt><dd>{stats ? `${stats.corrected} ${stats.corrected === 1 ? "recuerdo" : "recuerdos"}` : "…"}</dd></div>
            </dl>
          </CardContent>
        </Card>

        <Card as="section" className="md:col-span-2">
          <CardHeader
            titleAs="h2"
            title="Borrar todo"
            description="Borra todos tus recuerdos, sesiones y actividad. Tu cuenta y tus llaves se quedan, así que tus IAs pueden empezar de cero. No se puede deshacer."
          />
          {(done !== null || err) && (
            <CardContent>
              {done !== null && <p className="text-[15px]">Listo. Borraste {done} recuerdos. Tu memoria está vacía.</p>}
              {err && <p className="ea-err">{err}</p>}
            </CardContent>
          )}
          {done === null && (
            <CardFooter>
              <AlertDialog
                trigger={<Button variant="destructive" size="sm" style={{ marginInlineStart: "auto" }}>Borrar toda mi memoria</Button>}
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
            </CardFooter>
          )}
        </Card>
      </div>
    </>
  );
}
