import AsciiVideo from "./AsciiVideo";
import { ESTRELLAS } from "./Hero";

export default function Manifesto() {
  return (
    <section className="relative h-[110svh] min-h-[720px] overflow-hidden">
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
          <span className="gx-accent">deja algo.</span>
        </h2>
        <p className="gx-reveal gx-lead mt-9 max-w-[30ch]">Estela no deja que se pierda.</p>
      </div>
    </section>
  );
}
