"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Kbd } from "@/components/ui/kbd";
import { IcSearch } from "./icons";

const NAMES: Record<string, string> = { "": "Memoria", sesiones: "Sesiones", actividad: "Actividad", conectar: "Conectar", "tu-memoria": "Tu memoria" };

export default function Topbar() {
  const parts = usePathname().replace(/^\/app\/?/, "").split("/").filter(Boolean);
  const top = parts[0] || "";
  return (
    <header className="ea-top">
      <nav className="ea-crumbs" aria-label="Dónde estás">
        <span>Estela</span>
        <i>/</i>
        {parts.length > 1 ? <Link href={`/app/${top}`}>{NAMES[top]}</Link> : <b>{NAMES[top] ?? ""}</b>}
        {parts.length > 1 && (<><i>/</i><b>{top === "sesiones" ? "Sesión" : parts[1]}</b></>)}
      </nav>
      <button className="ea-top__search" onClick={() => window.dispatchEvent(new Event("estela:buscar"))}>
        <IcSearch />
        <span>Buscar en tu memoria</span>
        <span className="ea-top__kbd"><Kbd keys={["mod", "K"]} /></span>
      </button>
    </header>
  );
}
