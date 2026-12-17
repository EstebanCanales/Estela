"use client";
import "./v16-shell.css";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Wordmark } from "@/components/landing/Logo";
import { useStats } from "./bits";
import { plural } from "./api";
import { useEffect, useRef } from "react";
import { IcActivity, IcConnect, IcGraph, IcLogout, IcMemory, IcSessions, IcShield } from "./icons";

// unit: qué cuenta el número. En Actividad el número son las consultas de tus IAs, no los movimientos, y lo dice.
const NAV = [
  { href: "/app", label: "Memoria", count: "memories", unit: ["recuerdo", "recuerdos"], icon: IcMemory },
  { href: "/app/grafo", label: "Grafo", icon: IcGraph },
  { href: "/app/sesiones", label: "Sesiones", count: "sessions", unit: ["sesión", "sesiones"], icon: IcSessions },
  { href: "/app/actividad", label: "Actividad", count: "recalls", unit: ["consulta", "consultas"], show: true, icon: IcActivity },
  { href: "/app/conectar", label: "Conectar", count: "keys", unit: ["llave", "llaves"], icon: IcConnect },
  // En el teléfono vive en el menú de la cuenta, así las pestañas caben sin cortarse.
  { href: "/app/tu-memoria", label: "Tu memoria", icon: IcShield, menu: true },
] as const;

export default function Side({ name, email }: { name: string; email: string }) {
  const path = usePathname();
  const router = useRouter();
  const stats = useStats();
  const nav = useRef<HTMLElement>(null);
  // En el teléfono las pestañas se desplazan: un degradado avisa de que hay más, y la actual queda a la vista.
  useEffect(() => {
    const n = nav.current;
    if (!n) return;
    const mark = () => {
      n.dataset.start = n.scrollLeft > 2 ? "1" : "";
      n.dataset.end = n.scrollLeft + n.clientWidth < n.scrollWidth - 2 ? "1" : "";
    };
    n.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
    // Si solo falta el margen del final, llega hasta el final para que el degradado no tape la pestaña actual.
    if (n.scrollLeft > 0 && n.scrollWidth - n.clientWidth - n.scrollLeft < 12) n.scrollLeft = n.scrollWidth;
    mark();
    n.addEventListener("scroll", mark, { passive: true });
    window.addEventListener("resize", mark);
    return () => {
      n.removeEventListener("scroll", mark);
      window.removeEventListener("resize", mark);
    };
  }, [path]);
  async function out() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.replace("/");
    router.refresh();
  }
  const on = (href: string) => (href === "/app" ? path === "/app" : path.startsWith(href));
  return (
    <aside className="ea-side">
      <Link href="/app" aria-label="Estela" className="ea-side__brand">
        <Wordmark />
      </Link>
      <nav className="ea-nav" aria-label="App" ref={nav}>
        {NAV.map((n) => {
          const k = "count" in n && stats ? stats[n.count] : null;
          const what = k != null && "unit" in n ? plural(k, n.unit[0], n.unit[1]) : "";
          return (
            <Link key={n.href} href={n.href} aria-current={on(n.href) ? "page" : undefined} className={"menu" in n ? "ea-nav__menu" : undefined}>
              <n.icon />
              <span>{n.label}</span>
              {k != null && <em title={what} aria-label={what}>{"show" in n ? what : k}</em>}
            </Link>
          );
        })}
      </nav>
      <div className="ea-side__foot">
        <div className="ea-user">
          <span className="ea-user__av" aria-hidden>{name.charAt(0).toUpperCase()}</span>
          <span className="ea-user__id">
            <b>{name}</b>
            <small>{email}</small>
          </span>
          <button type="button" className="ea-user__out" onClick={out} aria-label="Cerrar sesión" title="Cerrar sesión">
            <IcLogout />
          </button>
        </div>
      </div>
    </aside>
  );
}
