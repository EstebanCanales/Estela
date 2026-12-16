"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Kbd } from "@/components/ui/kbd";
import { IcSearch } from "./icons";

const NAMES: Record<string, string> = { "": "Memoria", grafo: "Grafo", sesiones: "Sesiones", actividad: "Actividad", conectar: "Conectar", "tu-memoria": "Tu memoria" };

export default function Topbar() {
  const parts = usePathname().replace(/^\/app\/?/, "").split("/").filter(Boolean);
  const top = parts[0] || "";
  const deep = parts.length > 1;
  return (
    <header className="ea-top">
      <nav className="ea-crumbs" aria-label="Dónde estás">
        <Link href="/app" className="ea-crumbs__root">Estela</Link>
        <i aria-hidden>/</i>
        {deep ? <Link href={`/app/${top}`}>{NAMES[top]}</Link> : <b aria-current="page">{NAMES[top] ?? ""}</b>}
        {deep && (<><i aria-hidden>/</i><b aria-current="page">{top === "sesiones" ? "Sesión" : parts[1]}</b></>)}
      </nav>
      <button type="button" className="ea-top__search" onClick={() => window.dispatchEvent(new Event("estela:buscar"))}>
        <IcSearch />
        <span className="ea-top__label">Buscar en tu memoria</span>
        <span className="ea-top__kbd"><Kbd keys={["mod", "K"]} /></span>
      </button>
    </header>
  );
}
