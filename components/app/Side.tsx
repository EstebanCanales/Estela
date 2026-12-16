"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Wordmark } from "@/components/landing/Logo";

const NAV = [
  { href: "/app", label: "Memoria" },
  { href: "/app/sesiones", label: "Sesiones" },
  { href: "/app/conectar", label: "Conectar" },
];

export default function Side({ name, email }: { name: string; email: string }) {
  const path = usePathname();
  const router = useRouter();
  async function out() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/");
    router.refresh();
  }
  return (
    <aside className="ea-side">
      <Link href="/app" aria-label="Estela">
        <Wordmark />
      </Link>
      <nav className="ea-nav" aria-label="App">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} aria-current={path === n.href ? "page" : undefined}>
            <i />
            {n.label}
          </Link>
        ))}
      </nav>
      <div className="ea-side__foot">
        <div>
          <div className="text-[var(--alabaster)]">{name}</div>
          <div className="truncate">{email}</div>
        </div>
        <button onClick={out}>Cerrar sesión</button>
      </div>
    </aside>
  );
}
