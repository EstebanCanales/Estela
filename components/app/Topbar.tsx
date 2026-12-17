"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Kbd } from "@/components/ui/kbd";
import { IcLogout, IcSearch, IcShield } from "./icons";

const NAMES: Record<string, string> = { "": "Memoria", grafo: "Grafo", sesiones: "Sesiones", actividad: "Actividad", conectar: "Conectar", "tu-memoria": "Tu memoria" };

/** En el teléfono la barra lateral no tiene pie: la cuenta y la salida viven aquí, detrás del avatar. */
function Me({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", away);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("pointerdown", away);
      window.removeEventListener("keydown", esc);
    };
  }, [open]);
  async function out() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.replace("/");
    router.refresh();
  }
  return (
    <div className="ea-me" ref={box}>
      <button type="button" className="ea-me__btn" aria-haspopup="menu" aria-expanded={open} aria-label="Tu cuenta" title={email} onClick={() => setOpen(!open)}>
        {name.charAt(0).toUpperCase()}
      </button>
      {open && (
        <div className="ea-me__menu" role="menu" aria-label="Tu cuenta">
          <div className="ea-me__id">
            <b>{name}</b>
            <small>{email}</small>
          </div>
          <Link href="/app/tu-memoria" role="menuitem" className="ea-me__it" onClick={() => setOpen(false)}>
            <IcShield size={14} />Tu memoria
          </Link>
          <button type="button" role="menuitem" className="ea-me__it" onClick={out}>
            <IcLogout size={14} />Cerrar sesión
          </button>
        </div>
      )}
    </div>
  );
}

export default function Topbar({ name, email }: { name: string; email: string }) {
  const parts = usePathname().replace(/^\/app\/?/, "").split("/").filter(Boolean);
  const top = parts[0] || "";
  const deep = parts.length > 1;
  return (
    <header className="ea-top">
      <nav className="ea-crumbs" aria-label="Dónde estás">
        <Link href="/app" className="ea-crumbs__root">Estela</Link>
        <i aria-hidden className="ea-crumbs__sep0">/</i>
        {deep ? <Link href={`/app/${top}`}>{NAMES[top]}</Link> : <b aria-current="page">{NAMES[top] ?? ""}</b>}
        {deep && (<><i aria-hidden>/</i><b aria-current="page">{top === "sesiones" ? "Sesión" : parts[1]}</b></>)}
      </nav>
      <div className="ea-top__end">
        <button type="button" className="ea-top__search" aria-label="Buscar en tu memoria" onClick={() => window.dispatchEvent(new Event("estela:buscar"))}>
          <IcSearch />
          <span className="ea-top__label">Buscar en tu memoria</span>
          <span className="ea-top__kbd"><Kbd keys={["mod", "K"]} /></span>
        </button>
        <Me name={name} email={email} />
      </div>
    </header>
  );
}
