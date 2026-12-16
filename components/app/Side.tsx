"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Wordmark } from "@/components/landing/Logo";
import { useStats } from "./bits";
import { IcActivity, IcConnect, IcMemory, IcSessions, IcShield } from "./icons";

const NAV = [
  { href: "/app", label: "Memoria", count: "memories", icon: IcMemory },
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
          <span className="min-w-0 flex-1">
            <b>{name}</b>
            <small>{email}</small>
          </span>
          <button type="button" className="ea-user__out" onClick={out} aria-label="Cerrar sesión" title="Cerrar sesión">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2.5H3.5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1H6M10.5 11 13.5 8l-3-3M13.5 8H6" /></svg>
          </button>
        </div>
      </div>
    </aside>
  );
}
