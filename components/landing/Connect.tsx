import AiHub from "./AiHub";

export default function Connect() {
  return (
    <section id="conectar" className="gx-wrap gx-sec">
      <div className="gx-reveal flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <h2 className="gx-h2">
          Cualquier IA.
          <br />
          <span className="gx-accent">Una memoria.</span>
        </h2>
        <p className="gx-lead max-w-[30ch]">Se lo dices a una. Lo saben todas.</p>
      </div>
      <div className="mt-14 md:mt-20">
        <AiHub />
      </div>
    </section>
  );
}
