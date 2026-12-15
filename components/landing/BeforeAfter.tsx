import Placeholder from "./Placeholder";

export default function BeforeAfter() {
  return (
    <section className="gx-wrap gx-sec">
      <h2 className="gx-h2 gx-reveal max-w-[14ch]">
        La misma pregunta.
        <br />
        <span className="gx-accent">Otra respuesta.</span>
      </h2>
      <div className="mt-16 md:mt-24">
        <Placeholder />
      </div>
    </section>
  );
}
