import Link from "next/link";
import AsciiVideo from "./AsciiVideo";

export function Arrow() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M1 7h11M8 3l4 4-4 4" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

const v = (n: string) => [`video/${n}.webm`, `video/${n}.mp4`];
export const RAICES = v("raices");
export const CASCADA = v("cascada");
export const ESTRELLAS = v("estrellas");
export const AURORA = v("aurora");
export const FUEGO = v("fuego");
export const OLAS = v("olas");
export const GAVIOTA = "video/gaviota.jpg";
export const RAICES_FOTO = "video/raices-still.jpg";
export const ESTRELLAS_FOTO = "video/estrellas-still.jpg";
export const AURORA_FOTO = "video/aurora-still.jpg";

export default function Hero() {
  return (
    <section className="relative h-[100svh] min-h-[760px] overflow-hidden">
      <AsciiVideo sources={RAICES} box={[0.62, 0.5, 1.02]} boxMobile={[0.62, 0.3, 0.6]} levels={[0.06, 0.55]} className="gx-ascii" />

      <div className="gx-wrap relative z-10 flex h-full flex-col">
        <div className="mt-auto pb-20 md:pb-28">
          <h1 className="gx-h1 max-w-[11ch]">
            Tu IA ya no
            <br />
            <span className="gx-accent">empieza de cero.</span>
          </h1>
          <p className="gx-lead mt-7 max-w-[34ch]">
            Una memoria para todas tus IAs.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link href="/empezar" className="gx-chrome">
              Empezar gratis
            </Link>
            <a href="#como-funciona" className="gx-glassbtn">
              Cómo funciona
              <Arrow />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
