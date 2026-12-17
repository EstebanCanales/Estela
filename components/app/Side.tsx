"use client";
import "./v16-shell.css";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Wordmark } from "@/components/landing/Logo";
import { useStats } from "./bits";
import { IcActivity, IcConnect, IcGraph, IcLogout, IcMemory, IcSessions, IcShield } from "./icons";

const NAV = [
  { href: "/app", label: "Memoria", count: "memories", icon: IcMemory },
  { href: "/app/grafo", label: "Grafo", icon: IcGraph },
  { href: "/app/sesiones", label: "Sesiones", count: "sessions", icon: IcSessions },
  { href: "/app/actividad", label: "Actividad", count: "recalls", icon: IcActivity },
  { href: "/app/conectar", label: "Conectar", count: "keys", icon: IcConnect },
  { href: "/app/tu-memoria", label: "Tu memoria", icon: IcShield },
] as const;

export default function Side({ name, email }: { name: string; email: string }) {
  const path = usePathname();
  const router = useRouter();
  const stats = useStats();
  async function out() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/");
    router.refresh();
  }
  const on = (href: string) => (href === "/app" ? path === "/app" : path.startsWith(href));
  return (
    <aside className="ea-side">
      <Link href="/app" aria-label="Estela" className="ea-side__brand">
        <Wordmark />
      </Link>
      <nav className="ea-nav" aria-label="App">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} aria-current={on(n.href) ? "page" : undefined}>
            <n.icon />
            <span>{n.label}</span>
            {"count" in n && stats && <em>{stats[n.count]}</em>}
          </Link>
        ))}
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
