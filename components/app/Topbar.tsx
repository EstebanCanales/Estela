"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Kbd } from "@/components/ui/kbd";
import { LogoMark } from "@/components/landing/Logo";
import { Me } from "./Side";
import { IcSearch } from "./icons";

const NAMES: Record<string, string> = { "": "Flujo", memoria: "Memoria", sesiones: "Sesiones", actividad: "Actividad", conectar: "Conectar", "tu-memoria": "Tu memoria" };

/** La barra de arriba: dónde estás y el buscador (Ctrl K). En el teléfono también la marca y la cuenta. */
export default function Topbar({ name, email }: { name: string; email: string }) {
  const parts = usePathname().replace(/^\/app\/?/, "").split("/").filter(Boolean);
  const top = parts[0] || "";
  const deep = parts.length > 1;
  return (
    <header className="ea-top">
      <Link href="/app" aria-label="Estela" className="ea-top__mark">
        <LogoMark size={18} />
      </Link>
      <nav className="ea-crumbs" aria-label="Dónde estás">
        <Link href="/app" className="ea-crumbs__root">Estela</Link>
        <i aria-hidden className="ea-crumbs__sep0">/</i>
        {deep ? <Link href={`/app/${top}`}>{NAMES[top]}</Link> : <b aria-current="page">{NAMES[top] ?? ""}</b>}
        {deep && (<><i aria-hidden>/</i><b aria-current="page">{top === "sesiones" ? "Sesión" : parts[1]}</b></>)}
      </nav>
      <div className="ea-top__end">
        <button type="button" className="ea-top__search" aria-label="Buscar en tu memoria" onClick={() => window.dispatchEvent(new Event("estela:buscar"))}>
          <IcSearch size={14} />
          <span className="ea-top__label">Buscar…</span>
          <span className="ea-top__kbd"><Kbd keys={["mod", "K"]} /></span>
        </button>
        <Me name={name} email={email} className="ea-me--top" />
      </div>
    </header>
  );
}
