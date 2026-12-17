"use client";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import AsciiVideo from "@/components/landing/AsciiVideo";
import { Wordmark } from "@/components/landing/Logo";

import { ESTRELLAS as STARS } from "@/components/landing/Hero";

type Field = "name" | "email" | "password" | "form";

/** A qué campo va un error del servidor. "Correo o contraseña incorrectos" es de los dos, así que va arriba. */
function fieldOf(msg: string, field?: unknown): Field {
  if (field === "name" || field === "email" || field === "password") return field;
  const t = msg.toLowerCase();
  const mail = t.includes("correo"), pass = t.includes("contraseña");
  if (mail && pass) return "form";
  if (mail) return "email";
  if (pass) return "password";
  if (t.includes("nombre")) return "name";
  return "form";
}

export default function AuthForm({ mode }: { mode: "entrar" | "empezar" }) {
  const router = useRouter();
  const [error, setError] = useState<{ field: Field; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const isNew = mode === "empezar";
  const errFor = (f: Field) => (error?.field === f ? error.msg : undefined);
  const clear = (f: Field) => () => setError((e) => (e && (e.field === f || e.field === "form") ? null : e));

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const data = Object.fromEntries(new FormData(e.currentTarget));
    let ok = false;
    try {
      const r = await fetch(isNew ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(data),
      });
      const out = await r.json().catch(() => ({}));
      if (!r.ok) {
        const msg = out.error || "Algo salió mal. Intenta otra vez.";
        setError({ field: fieldOf(msg, out.field), msg });
        return;
      }
      ok = true;
      router.replace(isNew ? "/app/sesiones?bienvenida=1" : "/app");
      router.refresh();
    } catch {
      setError({ field: "form", msg: "No hay conexión. Revisa tu internet e intenta otra vez." });
    } finally {
      // Si entró, el botón sigue ocupado hasta que cambia la página.
      if (!ok) setBusy(false);
    }
  }

  return (
    <main className="gx ea-auth" data-theme="dark">
      <div className="ea-auth__bg" aria-hidden="true">
        <AsciiVideo sources={STARS} box={[0.5, 0.5, 1]} levels={[0.2, 0.85]} intensity={0.9} interactive={false} className="absolute inset-0" />
      </div>
      <div className="ea-auth__card ea-glass">
        <Link href="/" aria-label="Volver a Estela">
          <Wordmark />
        </Link>
        <h1 className="ea-h1 mt-10 !text-[40px]">{isNew ? <>Empieza tu <em>estela.</em></> : <>Hola de <em>nuevo.</em></>}</h1>
        <p className="ea-sub !text-[15px]">{isNew ? "Una cuenta, una memoria para todas tus IAs." : "Tu memoria te está esperando."}</p>
        <form onSubmit={submit} className="mt-8 flex flex-col gap-3">
          {error?.field === "form" && <p className="ea-auth__err" role="alert">{error.msg}</p>}
          {isNew && <TextField label="Tu nombre" name="name" autoComplete="name" error={errFor("name")} onChange={clear("name")} />}
          <TextField label="Correo" name="email" type="email" autoComplete="email" required error={errFor("email")} onChange={clear("email")} />
          <TextField
            label="Contraseña"
            name="password"
            type="password"
            autoComplete={isNew ? "new-password" : "current-password"}
            minLength={isNew ? 8 : undefined}
            hint={isNew ? "Al menos 8 caracteres." : undefined}
            error={errFor("password")}
            onChange={clear("password")}
            required
          />
          <Button type="submit" size="lg" loading={busy} className="mt-3 w-full">
            {isNew ? "Crear cuenta" : "Entrar"}
          </Button>
        </form>
        <p className="mt-6 text-center text-[14px] text-[var(--dim)]">
          {isNew ? "¿Ya tienes cuenta? " : "¿Primera vez? "}
          <Link href={isNew ? "/entrar" : "/empezar"} className="text-[var(--alabaster)] underline-offset-4 hover:underline">
            {isNew ? "Entra" : "Crea una"}
          </Link>
        </p>
      </div>
    </main>
  );
}
