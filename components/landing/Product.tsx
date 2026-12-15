import Placeholder from "./Placeholder";

export default function Product() {
  return (
    <section id="producto" className="gx-wrap gx-sec">
      <div className="gx-reveal flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <h2 className="gx-h2 max-w-[13ch]">
          Todo lo que sabe,
          <br />
          <span className="gx-accent">a la vista.</span>
        </h2>
        <p className="gx-lead max-w-[30ch]">Cada recuerdo con su origen y su fecha.</p>
      </div>
      <div className="mt-16 md:mt-24">
        <Placeholder tall />
      </div>
    </section>
  );
}
