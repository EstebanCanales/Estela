import Link from "next/link";
import { Wordmark } from "./Logo";

const COLS = [
  { h: "Producto", l: [["Cómo funciona", "#como-funciona"], ["Funciones", "#funciones"], ["Privacidad", "#privacidad"]] },
  { h: "Desarrolladores", l: [["Servidor MCP", "#conectar"], ["API", "#conectar"], ["Documentación", "/documentation"]] },
  { h: "Genio", l: [["Sobre nosotros", "/about"], ["Contacto", "/contacts"], ["Blog", "/blog"]] },
  { h: "Empieza hoy", l: [["Crear cuenta", "/login"], ["Entrar", "/login"]] },
];

export default function Closing() {
  return (
    <>
      <section className="relative overflow-hidden border-t border-[var(--line)]" aria-labelledby="close-title">
        {/* Degradado con grano, como cromo de obsidiana */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(70% 90% at 20% 110%, #e5e4e2 0%, rgba(229,228,226,.55) 22%, transparent 55%)," +
              "radial-gradient(60% 70% at 85% 0%, rgba(83,104,120,.9) 0%, transparent 60%)," +
              "linear-gradient(160deg, #0a0a0a 10%, #2a3640 55%, #8d99a3 100%)",
          }}
        />
        <svg className="absolute inset-0 h-full w-full opacity-40" aria-hidden="true">
          <circle cx="50%" cy="55%" r="38%" fill="none" stroke="#e5e4e2" strokeDasharray="3 6" strokeWidth="1" />
          <circle cx="50%" cy="55%" r="62%" fill="none" stroke="#e5e4e2" strokeDasharray="3 6" strokeWidth="1" />
          <line x1="0" y1="55%" x2="100%" y2="55%" stroke="#e5e4e2" strokeDasharray="3 6" />
          <line x1="50%" y1="0" x2="50%" y2="100%" stroke="#e5e4e2" strokeDasharray="3 6" />
        </svg>
        <div className="gx-wrap relative grid min-h-[86svh] place-items-center border-x border-[rgba(229,228,226,.12)] py-24 text-center">
          <div>
            <p className="gx-mono mb-6 text-[var(--alabaster)]/70">Memoria persistente para IA</p>
            <h2 id="close-title" className="text-[clamp(84px,17vw,240px)] font-medium leading-[0.85] tracking-[-0.06em] text-[var(--alabaster)] mix-blend-difference">
              genio
            </h2>
            <p className="mt-10 text-[clamp(28px,3.4vw,44px)] tracking-[-0.03em]">Empieza a recordar</p>
            <Link href="/login" className="gx-btn gx-btn--light mt-10">
              Crear mi memoria
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--line)]">
        <div className="gx-wrap border-x border-[var(--line)] px-6 pt-16 md:px-10">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
            <div>
              <Wordmark />
              <p className="mt-4 max-w-[28ch] text-[14px] leading-[1.55] text-[var(--mute)]">
                El lugar donde tu IA guarda todo lo que sabe de ti.
              </p>
            </div>
            {COLS.map((c) => (
              <div key={c.h}>
                <p className="gx-mono gx-label mb-4">{c.h}</p>
                <ul className="space-y-2.5 text-[14px]">
                  {c.l.map(([t, h]) => (
                    <li key={t}>
                      <a href={h} className="gx-link text-[var(--alabaster)]/85 hover:text-[var(--alabaster)]">
                        {t}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-16 flex flex-wrap justify-between gap-4 border-t border-[var(--line)] py-6">
            <span className="gx-mono gx-label">© 2026 Genio. Todos los derechos reservados</span>
            <span className="gx-mono gx-label">Hecho en Costa Rica</span>
          </div>
        </div>
      </footer>
    </>
  );
}
