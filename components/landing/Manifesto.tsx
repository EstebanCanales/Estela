import AsciiVideo from "./AsciiVideo";
import { ESTRELLAS } from "./Hero";

export default function Manifesto() {
  return (
    <section className="relative h-[92svh] min-h-[600px] overflow-hidden">
      <AsciiVideo
        sources={ESTRELLAS}
        box={[0.5, 0.5, 1.25]}
        boxMobile={[0.5, 0.5, 1.1]}
        levels={[0.22, 0.62]}
        className="gx-ascii gx-ascii--center"
      />
      <div className="gx-wrap relative z-10 flex h-full flex-col items-center justify-center text-center">
        <h2 className="gx-display gx-reveal">
          Cada conversación
          <br />
          <span className="gx-quiet">deja algo.</span>
        </h2>
        <p className="gx-reveal mt-8 max-w-[30ch] text-[17px] text-[var(--mute)]">Genio no deja que se pierda.</p>
      </div>
    </section>
  );
}
