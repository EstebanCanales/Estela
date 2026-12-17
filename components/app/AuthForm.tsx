"use client";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import AsciiVideo from "@/components/landing/AsciiVideo";
import { Wordmark } from "@/components/landing/Logo";

import { ESTRELLAS as STARS } from "@/components/landing/Hero";

export default function AuthForm({ mode }: { mode: "entrar" | "empezar" }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isNew = mode === "empezar";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const r = await fetch(isNew ? "/api/auth/register" : "/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(data),
    });
    const out = await r.json().catch(() => ({}));
    if (!r.ok) {
      setError(out.error || "Algo salió mal. Intenta otra vez.");
      setBusy(false);
      return;
    }
    router.replace(isNew ? "/app/sesiones?bienvenida=1" : "/app");
    router.refresh();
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
          {isNew && <TextField label="Tu nombre" name="name" autoComplete="name" />}
          <TextField label="Correo" name="email" type="email" autoComplete="email" required />
          <TextField
            label="Contraseña"
            name="password"
            type="password"
            autoComplete={isNew ? "new-password" : "current-password"}
            minLength={isNew ? 8 : undefined}
            hint={isNew ? "Al menos 8 caracteres." : undefined}
            error={error || undefined}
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
