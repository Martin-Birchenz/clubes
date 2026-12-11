import { HEADER_PATTERNS } from "../lib/clubTheme";

const line = "rgba(255,255,255,.32)";

/** Dibujo de la cancha/pileta del deporte principal del club (decorativo). */
export function SportPattern({ type }) {
  const box = { position: "absolute", border: `2px solid ${line}` };
  switch (type) {
    case "futbol":
      return (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
          <div style={{ ...box, inset: 14 }} />
          <div style={{ position: "absolute", left: "50%", top: 14, bottom: 14, width: 2, background: line }} />
          <div style={{ ...box, left: "50%", top: "50%", width: 150, height: 150, margin: "-75px 0 0 -75px", borderRadius: "50%" }} />
          <div style={{ ...box, left: 14, top: "50%", width: 90, height: 120, marginTop: -60, borderLeft: 0 }} />
          <div style={{ ...box, right: 14, top: "50%", width: 90, height: 120, marginTop: -60, borderRight: 0 }} />
        </div>
      );
    case "padel":
      return (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
          <div style={{ ...box, inset: 14 }} />
          <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: 4, marginLeft: -2, background: "rgba(255,255,255,.5)" }} />
          <div style={{ position: "absolute", left: "22%", right: "22%", top: "50%", height: 2, background: line }} />
          <div style={{ position: "absolute", left: "22%", top: 14, bottom: 14, width: 2, background: line }} />
          <div style={{ position: "absolute", right: "22%", top: 14, bottom: 14, width: 2, background: line }} />
        </div>
      );
    case "basquet":
      return (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
          <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(90deg, rgba(0,0,0,.06) 0 46px, transparent 46px 92px)" }} />
          <div style={{ ...box, inset: 14 }} />
          <div style={{ position: "absolute", left: "50%", top: 14, bottom: 14, width: 2, background: line }} />
          <div style={{ ...box, left: "50%", top: "50%", width: 110, height: 110, margin: "-55px 0 0 -55px", borderRadius: "50%" }} />
          <div style={{ ...box, left: 14, top: "50%", width: 130, height: 80, marginTop: -40, borderLeft: 0 }} />
          <div style={{ ...box, right: 14, top: "50%", width: 130, height: 80, marginTop: -40, borderRight: 0 }} />
        </div>
      );
    case "pileta":
      return (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
          <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(180deg, transparent 0 34px, rgba(255,255,255,.35) 34px 37px)" }} />
          <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(90deg, rgba(255,255,255,.10) 0 2px, transparent 2px 120px)" }} />
        </div>
      );
    default:
      return (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{ background: "repeating-linear-gradient(90deg, rgba(255,255,255,.08) 0 40px, transparent 40px 80px)" }}
        />
      );
  }
}

/**
 * Encabezado de sección del panel con el fondo deportivo del club.
 * `pattern`: futbol | padel | basquet | pileta | liso
 */
export default function ClubHeader({ pattern = "liso", eyebrow, title, children }) {
  const conf = HEADER_PATTERNS[pattern] || HEADER_PATTERNS.liso;
  const isLiso = !conf.bg;
  return (
    <header
      className="relative overflow-hidden px-4 sm:px-8 lg:px-10 pt-7 pb-7"
      style={{
        background: conf.bg || "var(--club)",
        color: isLiso ? "var(--club-ink)" : "#fff",
        borderBottom: "6px double var(--paper)",
      }}
    >
      <SportPattern type={pattern} />
      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div>
          {eyebrow && (
            <p className="text-[13px] tracking-[0.14em] uppercase font-semibold">{eyebrow}</p>
          )}
          <h1 className="mt-2 text-4xl sm:text-5xl leading-none">{title}</h1>
        </div>
        {children && <div className="flex flex-wrap gap-2.5">{children}</div>}
      </div>
    </header>
  );
}
