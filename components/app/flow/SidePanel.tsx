"use client";
// El panel de la derecha (abajo en el teléfono): qué es lo que tocaste y a dónde ir.
import Link from "next/link";
import { ago, KIND_LABEL, plural, userPreview } from "../api";
import { IcArrowRight, IcClose } from "../icons";
import type { Model, Pick } from "./data";
import { day, Logo } from "./nodes";

const memHref = (id: string) => `/app/memoria?m=${encodeURIComponent(id)}`;

function Head({ eyebrow, title, logo, onClose }: { eyebrow: string; title: string; logo?: React.ReactNode; onClose: () => void }) {
  return (
    <header className="ef-side__head">
      {logo}
      <div className="ef-side__ttl">
        <small>{eyebrow}</small>
        <h2>{title}</h2>
      </div>
      <button type="button" className="ef-ibtn" onClick={onClose} aria-label="Cerrar panel">
        <IcClose size={16} />
      </button>
    </header>
  );
}

function Facts({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="ef-facts">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Go({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="ef-btn ef-btn--primary" prefetch={false}>
      {children}
      <IcArrowRight size={14} />
    </Link>
  );
}

/** Una lista de recuerdos con su tipo y fecha; cada uno abre la Memoria. */
function Mems({ ids, m, title }: { ids: string[]; m: Model; title: string }) {
  const list = ids.map((id) => m.mem.get(id)).filter((x) => !!x);
  if (!list.length) return null;
  return (
    <section className="ef-side__sec">
      <h3>{title} <span>{list.length}</span></h3>
      <ul className="ef-list">
        {list.map((x) => (
          <li key={x.id}>
            <Link href={memHref(x.id)} prefetch={false}>
              <span className="ef-list__t">{x.text}</span>
              <span className="ef-list__m">{KIND_LABEL[x.kind]} · {day(x.updatedAt)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function SidePanel({ m, pick, onClose, onPick }: { m: Model; pick: Pick; onClose: () => void; onPick: (p: Pick) => void }) {
  const id = pick.id;

  if (pick.type === "mem") {
    const x = m.mem.get(id);
    if (!x) return null;
    const s = x.sessionId ? m.ses.get(x.sessionId) : undefined;
    return (
      <>
        <Head eyebrow={`Recuerdo · ${KIND_LABEL[x.kind]}`} title={x.text} onClose={onClose} />
        <div className="ef-side__body">
          <Facts
            rows={[
              ["Fuente", x.source],
              ["Guardado", day(x.createdAt)],
              ["Actualizado", ago(x.updatedAt)],
              ["Consultado", plural(x.recalls, "vez", "veces")],
              ...(x.history.length ? [["Versiones", String(x.history.length + 1)] as [string, string]] : []),
            ]}
          />
          {s && (
            <section className="ef-side__sec">
              <h3>Vino de</h3>
              <button type="button" className="ef-item" onClick={() => onPick({ type: "node", id: s.id })}>
                <span className="ef-list__t">{s.title}</span>
                <span className="ef-list__m">{s.source} · {day(s.createdAt)}</span>
              </button>
            </section>
          )}
          {x.history.length > 0 && (
            <section className="ef-side__sec">
              <h3>Antes decía</h3>
              <ul className="ef-list ef-list--plain">
                {x.history.map((h, i) => (
                  <li key={i}>
                    <span className="ef-list__t ef-strike">{h.text}</span>
                    <span className="ef-list__m">{h.source} · {day(h.at)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <footer className="ef-side__foot">
          <Go href={memHref(x.id)}>Abrir en Memoria</Go>
        </footer>
      </>
    );
  }

  if (id.startsWith("src:")) {
    const s = m.sources.find((x) => x.id === id);
    if (!s) return null;
    return (
      <>
        <Head eyebrow="Fuente" title={s.name} logo={<Logo name={s.name} size={18} />} onClose={onClose} />
        <div className="ef-side__body">
          <Facts rows={[["Sesiones", s.sessions.length], ["Recuerdos", s.memories.length], ["Último", s.last ? ago(s.last) : "—"]]} />
          {s.sessions.length > 0 && (
            <section className="ef-side__sec">
              <h3>Sesiones <span>{s.sessions.length}</span></h3>
              <ul className="ef-list">
                {s.sessions.map((x) => (
                  <li key={x.id}>
                    <Link href={`/app/sesiones/${x.id}`}>
                      <span className="ef-list__t">{x.title}</span>
                      <span className="ef-list__m">{day(x.createdAt)} · {plural(x.memoryIds.length, "recuerdo", "recuerdos")}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <Mems ids={s.memories.map((x) => x.id)} m={m} title="Recuerdos" />
        </div>
        <footer className="ef-side__foot">
          <Go href="/app/conectar">Conectar</Go>
        </footer>
      </>
    );
  }

  if (id.startsWith("key:")) {
    const k = m.keys.find((x) => x.id === id);
    if (!k) return null;
    return (
      <>
        <Head eyebrow="Llave de API" title={k.key.name} logo={<Logo name={k.key.name} size={18} />} onClose={onClose} />
        <div className="ef-side__body">
          <Facts
            rows={[
              ["Prefijo", <code key="p">{k.key.prefix}…</code>],
              ["Creada", day(k.key.createdAt)],
              ["Último uso", k.key.lastUsedAt ? ago(k.key.lastUsedAt) : "Sin usar"],
              ["Sesiones", k.sessions.length],
              ["Consultas", k.asks],
            ]}
          />
          <p className="ef-side__note">Cada IA usa su propia llave. Puedes crear otra o revocar esta desde Conectar.</p>
        </div>
        <footer className="ef-side__foot">
          <Go href="/app/conectar">Ver en Conectar</Go>
        </footer>
      </>
    );
  }

  if (id.startsWith("ses_") || id === "more:ses") {
    if (id === "more:ses") {
      const shown = new Set(m.sessions.map((s) => s.id));
      const rest = m.raw.sessions.filter((s) => !shown.has(s.id));
      return (
        <>
          <Head eyebrow="Sesiones" title={`${plural(rest.length, "sesión", "sesiones")} más`} onClose={onClose} />
          <div className="ef-side__body">
            <ul className="ef-list">
              {rest.map((x) => (
                <li key={x.id}>
                  <Link href={`/app/sesiones/${x.id}`}>
                    <span className="ef-list__t">{x.title}</span>
                    <span className="ef-list__m">{x.source} · {day(x.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <footer className="ef-side__foot">
            <Go href="/app/sesiones">Todas las sesiones</Go>
          </footer>
        </>
      );
    }
    const s = m.ses.get(id);
    if (!s) return null;
    return (
      <>
        <Head eyebrow="Sesión" title={s.title} logo={<Logo name={s.source} size={18} />} onClose={onClose} />
        <div className="ef-side__body">
          <Facts rows={[["Fuente", s.source], ["Fecha", `${day(s.createdAt)} · ${ago(s.createdAt)}`], ["Recuerdos", s.memoryIds.length]]} />
          {s.preview && <p className="ef-side__quote">{userPreview(s.preview)}{s.preview.length >= 160 ? "…" : ""}</p>}
          <Mems ids={s.memoryIds} m={m} title="Lo que dejó" />
        </div>
        <footer className="ef-side__foot">
          <Go href={`/app/sesiones/${s.id}`}>Abrir la sesión</Go>
        </footer>
      </>
    );
  }

  if (id === "loose") {
    const byKey = m.keys.filter((k) => k.writes && !k.sessions.length);
    return (
      <>
        <Head eyebrow="Sin sesión" title="Recuerdos sueltos" onClose={onClose} />
        <div className="ef-side__body">
          <p className="ef-side__note">Recuerdos que no vinieron de una conversación: los que escribiste a mano o los que una IA guardó sueltos por la API.</p>
          <Facts rows={[["Recuerdos", m.loose.length], ...(byKey.length ? [["Llaves", byKey.map((k) => k.key.name).join(", ")] as [string, string]] : [])]} />
          <Mems ids={m.loose.map((x) => x.id)} m={m} title="Recuerdos" />
        </div>
        <footer className="ef-side__foot">
          <Go href="/app">Ver en Memoria</Go>
        </footer>
      </>
    );
  }

  if (id === "estela") {
    const e = m.engine;
    return (
      <>
        <Head eyebrow="Motor" title="Estela" onClose={onClose} />
        <div className="ef-side__body">
          <p className="ef-side__note">Lee cada sesión, saca lo que vale la pena recordar, junta lo repetido y corrige lo que cambió.</p>
          <Facts rows={[["Guardados", e.saved], ["Repetidos", e.repeated], ["Corregidos", e.corrected], ["Consultas", e.recalls], ["Sesiones", m.raw.sessions.length]]} />
          <section className="ef-side__sec">
            <h3>Por tipo</h3>
            <dl className="ef-facts">
              {m.kinds.map((k) => (
                <div key={k.kind}>
                  <dt>{KIND_LABEL[k.kind]}</dt>
                  <dd>{k.mems.length}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
        <footer className="ef-side__foot">
          <Go href="/app/actividad">Ver actividad</Go>
        </footer>
      </>
    );
  }

  if (id.startsWith("kind:")) {
    const k = m.kinds.find((x) => x.id === id);
    if (!k) return null;
    return (
      <>
        <Head eyebrow="Recuerdos" title={KIND_LABEL[k.kind]} onClose={onClose} />
        <div className="ef-side__body">
          <Facts rows={[["Recuerdos", k.mems.length], ["Consultados", plural(k.mems.reduce((s, x) => s + x.recalls, 0), "vez", "veces")], ["Último", k.last ? ago(k.last) : "—"]]} />
          <Mems ids={k.mems.map((x) => x.id)} m={m} title="Todos" />
        </div>
        <footer className="ef-side__foot">
          <Go href="/app">Ver en Memoria</Go>
        </footer>
      </>
    );
  }

  if (id.startsWith("ask:")) {
    const a = m.asks.find((x) => x.id === id);
    if (!a) return null;
    return (
      <>
        <Head eyebrow="Consultas" title={a.name} logo={<Logo name={a.via} size={18} />} onClose={onClose} />
        <div className="ef-side__body">
          <Facts rows={[["Consultas", a.events.length], ["Recuerdos usados", a.memIds.size], ["Última", ago(a.events[0].at)]]} />
          <section className="ef-side__sec">
            <h3>Lo que preguntó</h3>
            <ul className="ef-list ef-list--plain">
              {a.events.slice(0, 12).map((e) => (
                <li key={e.id}>
                  <span className="ef-list__t">“{e.text}”</span>
                  <span className="ef-list__m">{ago(e.at)} · {plural(e.n ?? e.hits?.length ?? 0, "resultado", "resultados")}</span>
                </li>
              ))}
            </ul>
          </section>
          <Mems ids={[...a.memIds]} m={m} title="Recuerdos que recibió" />
        </div>
        <footer className="ef-side__foot">
          <Go href="/app/actividad">Ver actividad</Go>
        </footer>
      </>
    );
  }
  return null;
}

