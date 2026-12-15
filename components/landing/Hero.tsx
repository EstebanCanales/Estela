import Link from "next/link";
import AsciiVideo from "./AsciiVideo";

export function Arrow() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M1 7h11M8 3l4 4-4 4" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

export const FLOR = ["video/flor.webm", "video/flor.mp4"];

export default function Hero() {
  return (
    <section className="relative h-[100svh] min-h-[640px] overflow-hidden">
      <AsciiVideo sources={FLOR} box={[0.69, 0.5, 1.12]} boxMobile={[0.5, 0.34, 0.62]} className="gx-ascii" />

      <span className="gx-corner gx-corner--tl" />
      <span className="gx-corner gx-corner--tr" />
      <span className="gx-corner gx-corner--bl" />
      <span className="gx-corner gx-corner--br" />

      <div className="gx-wrap relative z-10 flex h-full flex-col">
        <div className="mt-[112px] flex justify-between">
          <span className="gx-mono gx-label">Memoria persistente para IA</span>
          <span className="gx-mono hidden text-[var(--mute)] sm:block gx-live">Recordando</span>
        </div>

        <div className="mt-auto pb-16 md:pb-20">
          <h1 className="gx-h1 max-w-[11ch]">
            Tu IA ya no
            <br />
            <span className="text-[var(--slate-hi)]">empieza de cero.</span>
          </h1>
          <p className="mt-6 max-w-[34ch] text-[17px] leading-snug text-[var(--mute)]">
            Una memoria para todas tus IAs.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link href="/login" className="gx-chrome">
              Empezar gratis
            </Link>
            <a href="#como-funciona" className="gx-ghost">
              Cómo funciona
              <Arrow />
            </a>
          </div>
        </div>

        <div className="hidden justify-between pb-8 md:flex">
          <span className="gx-mono gx-quiet">01 Guarda · 02 Ordena · 03 Recuerda</span>
          <span className="gx-mono gx-quiet">MCP · API</span>
        </div>
      </div>
    </section>
  );
}
