import { Link } from "react-router-dom";
import { MapPin, MessageCircle, ChevronDown, Clock } from "lucide-react";
import { useTenant } from "../../context/TenantContext";
import { SportPattern } from "../../components/ClubHeader";
import { HEADER_PATTERNS } from "../../lib/clubTheme";

/** Fondo dibujado para disciplinas sin foto, según el deporte. */
function patternFor(slug = "") {
  const s = slug.toLowerCase();
  if (s.includes("padel") || s.includes("tenis")) return "padel";
  if (s.includes("basq") || s.includes("voley") || s.includes("handb")) return "basquet";
  if (s.includes("nata") || s.includes("pileta") || s.includes("agua")) return "pileta";
  if (s.includes("futbol") || s.includes("hockey") || s.includes("rugby")) return "futbol";
  return "liso";
}

function Field({ pattern, className = "", children }) {
  const conf = HEADER_PATTERNS[pattern] || HEADER_PATTERNS.liso;
  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ background: conf.bg || "var(--club)", color: conf.bg ? "#fff" : "var(--club-ink)" }}
    >
      <SportPattern type={pattern} />
      <div className="relative">{children}</div>
    </div>
  );
}

export default function PublicClubHome() {
  const { tenant, theme, flags, contact, institutional } = useTenant();
  const base = `/c/${tenant.slug}`;
  const pattern = institutional?.headerPattern || "liso";
  const wa = (text) =>
    contact?.whatsappSecretary
      ? `https://wa.me/${contact.whatsappSecretary.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`
      : null;
  const joinUrl = wa(`Hola ${tenant.shortName}! Quiero información y requisitos para asociarme al club.`);
  const askUrl = wa(`Hola ${tenant.shortName}! Quería hacer una consulta.`);
  const disciplines = institutional?.disciplines || [];
  const faqs = institutional?.faqs || [];

  const heroContent = (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
      <p className="text-[13px] tracking-[0.16em] uppercase font-semibold">
        {[institutional?.foundedYear && `Fundado en ${institutional.foundedYear}`, tenant.city].filter(Boolean).join(" · ") ||
          tenant.shortName}
      </p>
      <h1 className="mt-3 text-5xl sm:text-7xl leading-[0.95] max-w-3xl">{tenant.name}</h1>
      {institutional?.heroSubtitle && (
        <p className="mt-5 text-lg sm:text-xl max-w-2xl opacity-95">{institutional.heroSubtitle}</p>
      )}
      <div className="mt-8 flex flex-wrap gap-3">
        {flags.hasMemberships && (
          <Link to={`${base}/mi-carnet`} className="inline-flex items-center min-h-12 px-6 bg-white text-ink font-bold border-2 border-white hover:bg-paper">
            Mi carnet y cuota
          </Link>
        )}
        {flags.hasBookings && (
          <Link to={`${base}/turnos`} className="inline-flex items-center min-h-12 px-6 border-2 border-current font-bold hover:bg-white/10">
            Reservar turno
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div>
      {theme?.heroBannerUrl ? (
        <section
          className="relative text-white bg-cover bg-center"
          style={{
            backgroundImage: `linear-gradient(100deg, rgba(43,33,24,.92) 0%, rgba(43,33,24,.7) 55%, rgba(43,33,24,.35) 100%), url("${theme.heroBannerUrl}")`,
            borderBottom: "6px double var(--paper)",
          }}
        >
          {heroContent}
        </section>
      ) : (
        <Field pattern={pattern} className="border-b-[6px] border-double border-paper">
          {heroContent}
        </Field>
      )}

      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-16 mt-10">
        <section aria-label="Accesos" className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {flags.hasMemberships && (
            <Link to={`${base}/mi-carnet`} className="ticket p-5 hover:bg-paper block">
              <p className="eyebrow">Socios</p>
              <p className="font-slab text-2xl mt-2">Carnet y cuota</p>
              <p className="mt-2 text-ink-soft">Mirá si estás al día, pagá online y mostrá tu carnet con QR en la entrada.</p>
            </Link>
          )}
          {flags.hasBookings && (
            <Link to={`${base}/turnos`} className="ticket p-5 hover:bg-paper block">
              <p className="eyebrow">Canchas y espacios</p>
              <p className="font-slab text-2xl mt-2">Reservar turno</p>
              <p className="mt-2 text-ink-soft">Horarios libres en tiempo real{flags.onlinePayments ? ", con seña online" : ""}.</p>
            </Link>
          )}
          {joinUrl && (
            <a href={joinUrl} target="_blank" rel="noreferrer" className="ticket p-5 hover:bg-paper block">
              <p className="eyebrow">¿Todavía no sos socio?</p>
              <p className="font-slab text-2xl mt-2">Asociate</p>
              <p className="mt-2 text-ink-soft">Escribile a secretaría y te pasan los requisitos y la cuota.</p>
            </a>
          )}
        </section>

        {(institutional?.historyText || institutional?.historyTitle) && (
          <section className="paper-card grid grid-cols-1 md:grid-cols-2 overflow-hidden">
            {institutional.historyImageUrl ? (
              <img
                src={institutional.historyImageUrl}
                alt={`Historia de ${tenant.name}`}
                className="w-full h-full min-h-64 object-cover grayscale hover:grayscale-0 transition duration-700"
              />
            ) : (
              <Field pattern={pattern} className="min-h-64 flex items-end">
                <p className="p-8 font-slab text-6xl">{institutional.foundedYear || initialsFallback(tenant.name)}</p>
              </Field>
            )}
            <div className="p-8 sm:p-10">
              <p className="eyebrow">Nuestra historia</p>
              <h2 className="mt-2 text-3xl sm:text-4xl">{institutional.historyTitle || tenant.name}</h2>
              {institutional.historyText && (
                <p className="mt-4 leading-relaxed whitespace-pre-line">{institutional.historyText}</p>
              )}
            </div>
          </section>
        )}

        {disciplines.length > 0 && (
          <section>
            <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-ink pb-3">
              <h2 className="text-3xl sm:text-4xl">Disciplinas</h2>
              <p className="text-ink-soft">Para socios y vecinos de todas las edades</p>
            </div>
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {disciplines.map((d) => (
                <article key={d.id} className="paper-card overflow-hidden flex flex-col">
                  {d.image_url ? (
                    <img src={d.image_url} alt={d.name} className="h-44 w-full object-cover" />
                  ) : (
                    <Field pattern={patternFor(d.slug || d.name)} className="h-32" />
                  )}
                  <div className="p-5 flex-1 flex flex-col gap-3">
                    <h3 className="font-slab text-2xl">{d.name}</h3>
                    {d.description && <p className="text-ink-soft leading-relaxed">{d.description}</p>}
                    {d.schedule_info && (
                      <p className="mt-auto pt-3 border-t border-dotted border-paper-dash flex items-center gap-2 text-sm font-semibold">
                        <Clock className="h-4 w-4" aria-hidden="true" /> {d.schedule_info}
                      </p>
                    )}
                    {d.has_bookings && flags.hasBookings ? (
                      <Link to={`${base}/turnos`} className="text-sm font-semibold underline underline-offset-4">
                        Ver turnos libres
                      </Link>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {(institutional?.classGroups || []).length > 0 && (
          <section>
            <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-ink pb-3">
              <h2 className="text-3xl sm:text-4xl">Escuelitas y clases</h2>
              <p className="text-ink-soft">Grupos con profe, por edad y nivel</p>
            </div>
            <div className="mt-2">
              {institutional.classGroups.map((g) => {
                const url = wa(`Hola ${tenant.shortName}! Quiero inscribir a alguien en ${g.discipline_name} · ${g.name}.`);
                return (
                  <div key={g.id} className="py-4 border-b border-dotted border-paper-dash flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="eyebrow">{g.discipline_name}{g.age_range ? ` · ${g.age_range}` : ""}</p>
                      <p className="font-slab text-xl">{g.name}</p>
                      <p className="text-ink-soft text-sm">
                        {[g.schedule_summary, g.coach_name && `Profe ${g.coach_name}`, g.monthly_fee > 0 && `$${g.monthly_fee.toLocaleString("es-AR")}/mes`]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    {g.full ? (
                      <span className="px-3 py-1.5 border border-paper-dash text-sm font-semibold text-ink-soft">Cupo completo</span>
                    ) : url ? (
                      <a href={url} target="_blank" rel="noreferrer" className="min-h-11 px-4 inline-flex items-center gap-2 border border-ink font-semibold">
                        <MessageCircle className="h-4 w-4" aria-hidden="true" /> Quiero inscribirme
                      </a>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <section className="relative overflow-hidden bg-club text-club-ink">
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-3" style={{ background: "repeating-linear-gradient(90deg, rgba(255,255,255,.85) 0 22px, transparent 22px 44px)" }} />
          <div className="p-8 sm:p-12 max-w-3xl">
            <h2 className="text-3xl sm:text-4xl">Ser socio tiene sus ventajas</h2>
            <p className="mt-4 text-lg opacity-95">
              Precio de socio en canchas, entrada ágil con tu carnet digital y todas las actividades del club.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {joinUrl && (
                <a href={joinUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 min-h-12 px-5 bg-white text-ink font-bold">
                  <MessageCircle className="h-4 w-4" aria-hidden="true" /> Quiero asociarme
                </a>
              )}
              {flags.hasMemberships && (
                <Link to={`${base}/mi-carnet`} className="inline-flex items-center min-h-12 px-5 border-2 border-current font-bold">
                  Ya soy socio
                </Link>
              )}
            </div>
          </div>
        </section>

        {faqs.length > 0 && (
          <section className="max-w-3xl">
            <h2 className="text-3xl sm:text-4xl border-b-2 border-ink pb-3">Preguntas frecuentes</h2>
            <div className="mt-2">
              {faqs.map((f) => (
                <details key={f.id} className="group border-b border-dotted border-paper-dash py-4">
                  <summary className="flex items-center justify-between gap-3 cursor-pointer font-semibold text-lg list-none">
                    {f.question}
                    <ChevronDown className="h-5 w-5 shrink-0 transition group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <p className="mt-2 text-ink-soft leading-relaxed whitespace-pre-line">{f.answer}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        <section id="contacto" className="paper-card p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <p className="eyebrow">Secretaría</p>
            <h2 className="mt-1 text-3xl">¿Tenés alguna consulta?</h2>
            {institutional?.address && (
              <p className="mt-2 flex items-center gap-2 text-ink-soft">
                <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                {institutional.address}
                {tenant.city ? `, ${tenant.city}` : ""}
              </p>
            )}
          </div>
          {askUrl && (
            <a href={askUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 min-h-12 px-6 bg-ink text-paper font-bold shrink-0">
              <MessageCircle className="h-4 w-4" aria-hidden="true" /> Escribir por WhatsApp
            </a>
          )}
        </section>
      </div>
    </div>
  );
}

function initialsFallback(name = "") {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
}
