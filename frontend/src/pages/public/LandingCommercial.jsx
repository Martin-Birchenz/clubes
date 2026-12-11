import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X, MessageCircle, Mail, ArrowRight, Check, ChevronDown } from "lucide-react";
import { SportPattern } from "../../components/ClubHeader";

const WHATSAPP_NUMBER = "5491176850348";
const WHATSAPP_DISPLAY = "+54 9 11 7685-0348";
const EMAIL_CONTACT = "birchenzmartin@gmail.com";
const INSTAGRAM_HANDLE = "birchenz_martin_";
const AGENCY_URL = "https://mbsoftware.com.ar";
const GREEN = "#1e6b3a";

const wa = (text) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

const PROBLEMS = [
  ["Las cuotas se anotan en planillas y nadie sabe bien quién debe.", "La morosidad se calcula sola por vencimiento y en el inicio ves quién vence esta semana."],
  ["El socio tiene que ir al club o mandar el comprobante para pagar.", "Paga desde el celular con Mercado Pago y su cuota se actualiza al instante."],
  ["Los turnos están en un cuaderno y se pisan.", "Cada cancha tiene sus horarios; los turnos libres se ven en la web y no se pueden superponer."],
  ["La caja de la cantina no cierra y no se sabe por qué.", "Apertura y cierre por turno, ventas por medio de pago, stock y sobrante o faltante al cerrar."],
  ["El club no tiene web o depende de alguien para actualizarla.", "Web propia con escudo, colores, historia y disciplinas, que el club edita desde el panel."],
];

const MODULES = [
  { tag: "Secretaría", title: "Socios y cuotas", text: "Padrón con alta y ficha de cada socio, importación desde Excel, categorías, historial de pagos y morosidad automática." },
  { tag: "Tesorería", title: "Cobro online con Mercado Pago", text: "Cuotas y señas de turnos pagadas online. La plata va directo a la cuenta del club: SportCore no cobra comisión." },
  { tag: "Socios", title: "Carnet digital con QR", text: "Cada socio ve su carnet y su estado desde el celular. El QR está protegido con un código personal." },
  { tag: "Disciplinas", title: "Turnos para todos los deportes", text: "Horarios por cancha, duración por deporte, turnos fijos semanales, espacios con cupo y reserva online con seña." },
  { tag: "Cantina", title: "Cantina y caja", text: "Punto de venta con stock, egresos y cierre de caja con el detalle por efectivo, transferencia, débito y Mercado Pago." },
  { tag: "Portería", title: "Control de acceso", text: "Se escanea el QR o se tipea el DNI: verde si está al día, rojo si debe o está suspendido." },
  { tag: "Identidad", title: "Web del club", text: "Portada con la cancha del deporte del club, historia, disciplinas, preguntas frecuentes y turnos libres." },
];

const SOON = [
  ["Escuelitas y clases", "Grupos, alumnos inscriptos, asistencia y cuota por actividad."],
  ["Avisos automáticos", "Recordatorios de vencimiento por WhatsApp sin que secretaría tenga que mandarlos."],
  ["Asistente con IA", "Respuestas automáticas a consultas frecuentes con los datos reales del club."],
];

const FAQS = [
  ["¿Qué necesita el club para empezar?", "Los datos básicos (escudo, colores, alias o CBU) y el listado de socios en Excel o CSV. Nosotros configuramos el club e importamos el padrón."],
  ["¿La plata de las cuotas pasa por SportCore?", "No. Cada club vincula su propia cuenta de Mercado Pago y los pagos le llegan directo. SportCore no cobra comisión por pago."],
  ["¿Se puede usar desde el celular?", "Sí. El panel, la portería, el turnero, la web y el carnet funcionan en celulares, tablets y computadoras, sin instalar nada."],
  ["¿Cuánto tarda la puesta en marcha?", "Configuramos el club, migramos los socios y capacitamos al equipo. Consultanos por los plazos para tu club."],
  ["¿Tiene inteligencia artificial?", "Todavía no. Estamos desarrollando un asistente para responder consultas frecuentes; hoy SportCore te ayuda con los avisos por WhatsApp desde el panel."],
  ["¿Cuánto cuesta?", "Un costo de implementación y un abono mensual según los módulos que use el club. Pedinos una propuesta a medida."],
];

const PLANS = [
  {
    name: "Gestión",
    lead: "Para ordenar socios, cuotas, turnos y cantina.",
    items: ["Panel completo del club", "Carnet digital y portería con QR", "Turnero por cancha", "Cantina y caja", "Importación inicial del padrón", "Alojamiento, copias de seguridad y soporte"],
    msg: "Hola Martín! Quiero conocer los valores del plan Gestión de SportCore para nuestro club.",
  },
  {
    name: "Gestión + Web",
    lead: "Lo mismo, más la web institucional completa y el cobro online.",
    items: ["Todo lo del plan Gestión", "Web del club con historia, disciplinas y preguntas frecuentes", "Cobro de cuotas y señas con Mercado Pago", "Reserva online de turnos"],
    msg: "Hola Martín! Quiero conocer los valores del plan Gestión + Web de SportCore para nuestro club.",
  },
];

function Stripes({ className = "h-2.5" }) {
  return (
    <div
      aria-hidden="true"
      className={className}
      style={{ background: `repeating-linear-gradient(90deg, ${GREEN} 0 22px, var(--paper) 22px 44px)` }}
    />
  );
}

/** Ejemplos dibujados del producto (no son capturas de un club real). */
function SampleCard() {
  return (
    <div className="relative overflow-hidden rounded-2xl p-5 text-white shadow-[0_14px_30px_rgba(0,0,0,.3)]" style={{ background: "#a3122a" }}>
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-2.5" style={{ background: "repeating-linear-gradient(90deg, rgba(255,255,255,.9) 0 16px, transparent 16px 32px)" }} />
      <p className="mt-1 font-slab text-lg">Club de ejemplo</p>
      <p className="text-[10px] tracking-[0.16em] uppercase">Carnet de socio</p>
      <div className="mt-4 flex items-center gap-4">
        <div aria-hidden="true" className="h-20 w-20 bg-white p-2 grid grid-cols-5 gap-[3px]">
          {"1101110101011101010111011".split("").map((c, i) => (
            <span key={i} className={c === "1" ? "bg-ink" : ""} />
          ))}
        </div>
        <div>
          <p className="font-bold">Socia de ejemplo</p>
          <p className="text-xs">N° 0218 · Activo</p>
          <p className="mt-2 inline-block px-2 py-0.5 border-2 border-white rounded text-[11px] font-bold tracking-[0.12em] -rotate-3">AL DÍA</p>
        </div>
      </div>
    </div>
  );
}

function SampleAgenda() {
  const slots = [["18:00", 1], ["19:00", 0], ["20:00", 0], ["21:00", 1], ["22:00", 1], ["23:00", 0]];
  return (
    <div className="paper-card p-4 text-ink">
      <p className="font-slab text-lg">Cancha 1 · Fútbol 5</p>
      <p className="text-xs text-ink-soft">1 h · tocá un horario libre</p>
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        {slots.map(([h, free]) => (
          <span key={h} className={`px-2 py-2 text-center text-sm border ${free ? "border-ink font-semibold" : "border-paper-line bg-paper text-ink-soft line-through"}`}>
            {h}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function LandingCommercial() {
  const [open, setOpen] = useState(false);
  const [lead, setLead] = useState({ clubName: "", contactName: "", city: "", size: "100 a 300 socios", message: "" });
  const [sent, setSent] = useState(false);

  const submitLead = (e) => {
    e.preventDefault();
    const text = `Hola Martín! Te escribo desde la web de SportCore.\n• Club: ${lead.clubName}\n• Contacto: ${lead.contactName}\n• Localidad: ${lead.city}\n• Tamaño: ${lead.size}${lead.message ? `\n• Consulta: ${lead.message}` : ""}`;
    window.open(wa(text), "_blank", "noopener,noreferrer");
    setSent(true);
  };

  const nav = [
    ["#problemas", "Qué resuelve"],
    ["#modulos", "Módulos"],
    ["#planes", "Planes"],
    ["#preguntas", "Preguntas"],
  ];
  const field = "w-full border border-paper-dash bg-paper-card px-3.5 py-3";

  return (
    <div className="club-panel min-h-screen scroll-smooth">
      <header className="sticky top-0 z-40 bg-ink text-paper">
        <Stripes />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <a href="#inicio" className="flex items-center gap-3">
            <img src="/logo-sport.png" alt="" className="h-10 w-10 object-contain bg-paper p-1" />
            <span>
              <span className="font-slab text-2xl leading-none block">SportCore</span>
              <span className="text-[10px] tracking-[0.16em] uppercase text-paper-line">MB Software</span>
            </span>
          </a>
          <nav aria-label="Secciones" className="hidden md:flex items-center gap-1 text-[15px] font-semibold">
            {nav.map(([href, label]) => (
              <a key={href} href={href} className="px-3 py-2 hover:underline underline-offset-[7px] decoration-2">
                {label}
              </a>
            ))}
            <Link to="/login" className="px-3 py-2 hover:underline underline-offset-[7px] decoration-2">Ingresar</Link>
            <a href="#contacto" className="ml-2 min-h-11 px-4 inline-flex items-center bg-paper text-ink font-bold">Pedir una demo</a>
          </nav>
          <button type="button" onClick={() => setOpen((v) => !v)} className="md:hidden p-2.5 bg-white/10" aria-label={open ? "Cerrar menú" : "Abrir menú"} aria-expanded={open}>
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {open && (
          <nav aria-label="Secciones" className="md:hidden border-t border-dashed border-ink-soft px-4 py-2">
            {[...nav, ["#contacto", "Pedir una demo"]].map(([href, label]) => (
              <a key={href} href={href} onClick={() => setOpen(false)} className="block px-3 py-3 font-semibold">{label}</a>
            ))}
            <Link to="/login" className="block px-3 py-3 font-semibold">Ingresar</Link>
          </nav>
        )}
      </header>

      <section id="inicio" className="relative overflow-hidden text-white" style={{ background: GREEN, borderBottom: "6px double var(--paper)" }}>
        <SportPattern type="futbol" />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-12 items-center">
          <div>
            <p className="text-[13px] tracking-[0.16em] uppercase font-semibold">Software para clubes · Argentina</p>
            <h1 className="mt-3 text-5xl sm:text-6xl leading-[0.95]">El sistema del club de barrio</h1>
            <p className="mt-5 text-lg sm:text-xl max-w-xl opacity-95">
              Socios, cuotas, cobro online, carnet con QR, turnos, cantina, portería y la web del club. Todo en un solo lugar y con la identidad de tu institución.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#contacto" className="min-h-12 px-6 inline-flex items-center bg-white text-ink font-bold">Pedir una demo</a>
              <a href="#modulos" className="min-h-12 px-6 inline-flex items-center gap-2 border-2 border-white font-bold hover:bg-white/10">
                Ver los módulos <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm">
              <li className="flex items-center gap-1.5"><Check className="h-4 w-4" aria-hidden="true" /> En la nube, sin instalar nada</li>
              <li className="flex items-center gap-1.5"><Check className="h-4 w-4" aria-hidden="true" /> Escudo y colores del club</li>
              <li className="flex items-center gap-1.5"><Check className="h-4 w-4" aria-hidden="true" /> La plata va directo al club</li>
            </ul>
          </div>
          <div className="space-y-4 max-w-sm w-full lg:justify-self-end">
            <SampleCard />
            <SampleAgenda />
            <p className="text-xs opacity-80">Ejemplos ilustrativos del carnet y la agenda.</p>
          </div>
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-4 sm:px-6">
        <section id="problemas" className="pt-16 scroll-mt-24">
          <p className="eyebrow">Qué resuelve</p>
          <h2 className="mt-1 text-4xl border-b-2 border-ink pb-3">Los problemas de todos los clubes</h2>
          <div className="mt-2">
            {PROBLEMS.map(([before, after]) => (
              <div key={before} className="grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-8 py-5 border-b border-dotted border-paper-dash">
                <p className="text-ink-soft"><span className="eyebrow mr-2">Antes</span>{before}</p>
                <p className="font-semibold"><span className="eyebrow mr-2" style={{ color: GREEN }}>Con SportCore</span>{after}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="modulos" className="pt-16 scroll-mt-24">
          <p className="eyebrow">Módulos</p>
          <h2 className="mt-1 text-4xl border-b-2 border-ink pb-3">Todo lo que el club necesita</h2>
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {MODULES.map((m) => (
              <article key={m.title} className="ticket p-5">
                <p className="eyebrow">{m.tag}</p>
                <h3 className="mt-2 font-slab text-2xl">{m.title}</h3>
                <p className="mt-2 text-ink-soft leading-relaxed">{m.text}</p>
              </article>
            ))}
          </div>
          <div className="mt-8 paper-card p-5">
            <p className="font-slab text-xl">En desarrollo</p>
            <ul className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-4">
              {SOON.map(([t, d]) => (
                <li key={t}>
                  <p className="font-semibold">{t}</p>
                  <p className="text-sm text-ink-soft">{d}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="planes" className="pt-16 scroll-mt-24">
          <p className="eyebrow">Planes</p>
          <h2 className="mt-1 text-4xl border-b-2 border-ink pb-3">Según lo que use tu club</h2>
          <p className="mt-3 text-ink-soft max-w-2xl">
            Cada club tiene sus datos separados de los demás. Se paga una implementación inicial y un abono mensual fijo.
          </p>
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            {PLANS.map((p, i) => (
              <article key={p.name} className={`p-6 flex flex-col ${i === 1 ? "bg-ink text-paper" : "paper-card"}`}>
                <h3 className="font-slab text-3xl">{p.name}</h3>
                <p className={`mt-2 ${i === 1 ? "text-paper-line" : "text-ink-soft"}`}>{p.lead}</p>
                <ul className="mt-5 space-y-2 flex-1">
                  {p.items.map((it) => (
                    <li key={it} className="flex gap-2"><Check className="h-5 w-5 shrink-0" aria-hidden="true" />{it}</li>
                  ))}
                </ul>
                <a
                  href={wa(p.msg)}
                  target="_blank"
                  rel="noreferrer"
                  className={`mt-6 min-h-12 inline-flex items-center justify-center font-bold ${i === 1 ? "bg-paper text-ink" : "bg-ink text-paper"}`}
                >
                  Consultar valores
                </a>
              </article>
            ))}
          </div>
        </section>

        <section id="preguntas" className="pt-16 scroll-mt-24 max-w-3xl">
          <p className="eyebrow">Preguntas</p>
          <h2 className="mt-1 text-4xl border-b-2 border-ink pb-3">Preguntas frecuentes</h2>
          {FAQS.map(([q, a]) => (
            <details key={q} className="group border-b border-dotted border-paper-dash py-4">
              <summary className="flex items-center justify-between gap-3 cursor-pointer font-semibold text-lg list-none">
                {q}
                <ChevronDown className="h-5 w-5 shrink-0 transition group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="mt-2 text-ink-soft leading-relaxed">{a}</p>
            </details>
          ))}
        </section>

        <section id="contacto" className="pt-16 scroll-mt-24 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div>
            <p className="eyebrow">Contacto</p>
            <h2 className="mt-1 text-4xl">Llevá tu club a SportCore</h2>
            <p className="mt-3 text-ink-soft max-w-md">
              Contanos de tu club y te mostramos cómo quedaría, con tu escudo y tus colores.
            </p>
            <ul className="mt-6 space-y-3">
              <li>
                <a href={wa("Hola Martín! Quiero saber más sobre SportCore para nuestro club.")} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 font-semibold underline underline-offset-4">
                  <MessageCircle className="h-5 w-5" aria-hidden="true" /> WhatsApp {WHATSAPP_DISPLAY}
                </a>
              </li>
              <li>
                <a href={`mailto:${EMAIL_CONTACT}`} className="inline-flex items-center gap-2 font-semibold underline underline-offset-4">
                  <Mail className="h-5 w-5" aria-hidden="true" /> {EMAIL_CONTACT}
                </a>
              </li>
              <li>
                <a href={`https://instagram.com/${INSTAGRAM_HANDLE}`} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-4">
                  Instagram @{INSTAGRAM_HANDLE}
                </a>
              </li>
            </ul>
          </div>

          <form onSubmit={submitLead} className="paper-card p-6 space-y-4">
            <p className="font-slab text-2xl">Pedí una demo</p>
            <label className="block">
              <span className="block font-semibold mb-1">Club *</span>
              <input required value={lead.clubName} onChange={(e) => setLead({ ...lead, clubName: e.target.value })} placeholder="Ej: Club Atlético…" className={field} />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="block font-semibold mb-1">Tu nombre *</span>
                <input required value={lead.contactName} onChange={(e) => setLead({ ...lead, contactName: e.target.value })} className={field} />
              </label>
              <label className="block">
                <span className="block font-semibold mb-1">Localidad *</span>
                <input required value={lead.city} onChange={(e) => setLead({ ...lead, city: e.target.value })} className={field} />
              </label>
            </div>
            <label className="block">
              <span className="block font-semibold mb-1">Cantidad de socios</span>
              <select value={lead.size} onChange={(e) => setLead({ ...lead, size: e.target.value })} className={field}>
                <option>Menos de 100 socios</option>
                <option>100 a 300 socios</option>
                <option>300 a 1000 socios</option>
                <option>Más de 1000 socios</option>
              </select>
            </label>
            <label className="block">
              <span className="block font-semibold mb-1">Consulta</span>
              <textarea rows="3" value={lead.message} onChange={(e) => setLead({ ...lead, message: e.target.value })} className={field} />
            </label>
            <button type="submit" className="w-full min-h-12 inline-flex items-center justify-center gap-2 bg-ink text-paper font-bold cursor-pointer">
              <MessageCircle className="h-4 w-4" aria-hidden="true" /> Enviar por WhatsApp
            </button>
            {sent && <p role="status" className="text-sm">Se abrió WhatsApp con tu consulta. Si no se abrió, escribinos al {WHATSAPP_DISPLAY}.</p>}
          </form>
        </section>
      </main>

      <footer className="bg-ink text-paper mt-20">
        <Stripes />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-wrap items-center justify-between gap-4 text-sm">
          <div className="flex items-center gap-3">
            <img src="/logo-sport.png" alt="" className="h-9 w-9 object-contain bg-paper p-1" />
            <div>
              <p className="font-slab text-xl leading-none">SportCore</p>
              <p className="text-paper-line text-xs">
                Un producto de <a href={AGENCY_URL} target="_blank" rel="noreferrer" className="underline">MB Software</a>
              </p>
            </div>
          </div>
          <Link to="/login" className="underline">Ingreso a clubes</Link>
        </div>
      </footer>
    </div>
  );
}
