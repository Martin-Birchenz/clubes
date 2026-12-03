import { useState } from "react";
import { Link } from "react-router-dom";
import {
  QrCode,
  Users,
  CalendarDays,
  Store,
  ShieldCheck,
  Smartphone,
  Bot,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Play,
  MessageCircle,
  Mail,
  Globe,
  ChevronDown,
  Clock,
  BarChart3,
  Layers,
  Send,
  Sparkles,
  Lock,
  ScanLine,
  Receipt,
} from "lucide-react";

const WHATSAPP_NUMBER = "5491176850348";
const WHATSAPP_DISPLAY = "+54 9 11 7685-0348";
const EMAIL_CONTACT = "birchenzmartin@gmail.com";
const INSTAGRAM_HANDLE = "birchenz_martin_";
const AGENCY_URL = "https://mbsoftware.com.ar";

function InstagramIcon({ className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function buildWaLink(text) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

export default function LandingCommercial() {
  const [activePreview, setActivePreview] = useState("admin");
  const [qrDemoValid, setQrDemoValid] = useState(true);
  const [opsTab, setOpsTab] = useState("turnos");
  const [leadForm, setLeadForm] = useState({
    clubName: "",
    contactName: "",
    city: "",
    membersApprox: "100 - 300 socios",
    message: "",
  });
  const [leadSent, setLeadSent] = useState(false);

  const handleLeadSubmit = (e) => {
    e.preventDefault();
    const summary = `Hola Martín! Te escribo desde la web de *SportCore (MB Software)*.\n• *Club:* ${leadForm.clubName}\n• *Contacto:* ${leadForm.contactName}\n• *Localidad:* ${leadForm.city}\n• *Tamaño:* ${leadForm.membersApprox}${
      leadForm.message ? `\n• *Consulta:* ${leadForm.message}` : ""
    }`;
    window.open(buildWaLink(summary), "_blank", "noopener,noreferrer");
    setLeadSent(true);
  };

  const modules = [
    {
      icon: Users,
      title: "Padrón Inteligente y Cobranza",
      desc: "Importación masiva desde Excel/CSV con validación automática. Control en tiempo real de socios al día, deudores, categorías y vencimientos.",
      benefit:
        "Eliminá planillas duplicadas y reducí la morosidad con seguimiento claro.",
      tag: "Secretaría y Tesorería",
    },
    {
      icon: QrCode,
      title: "Carnet Digital con QR Único",
      desc: "Cada socio consulta su estado de cuenta con su DNI desde el celular, visualiza su carnet con QR y accede al alias de transferencia del club.",
      benefit: "Cero costos de impresión de plásticos y autogestión 24/7.",
      tag: "Portal del Socio",
    },
    {
      icon: CalendarDays,
      title: "Turnero de Canchas y Espacios",
      desc: "Agenda visual aislada por disciplina (Fútbol, Tenis, Pádel, Paleta, Salón) con tarifas diferenciadas para socios y grilla pública en vivo.",
      benefit:
        "Evitá superposiciones de horarios y tomá reservas directo por WhatsApp.",
      tag: "Disciplinas",
    },
    {
      icon: Store,
      title: "Cantina, Buffet y Caja por Turno",
      desc: "Punto de venta ágil con apertura y cierre de caja, control de stock, registro de egresos y desglose por efectivo, transferencia y débito.",
      benefit: "Arqueo exacto al finalizar cada jornada deportiva o evento.",
      tag: "Punto de Venta",
    },
    {
      icon: ShieldCheck,
      title: "Control de Acceso QR en Portería",
      desc: "Validación instantánea desde cualquier teléfono en portería o pileta. Indica en pantalla verde o roja si el socio está habilitado.",
      benefit: "Control efectivo de ingreso sin frenar la fila en horas pico.",
      tag: "Accesos",
    },
    {
      icon: Globe,
      title: "Portal Web Institucional Propio",
      desc: "Sitio web con el escudo, colores institucionales, historia del club, galería de disciplinas y preguntas frecuentes administrables.",
      benefit:
        "Presencia digital moderna sin depender de terceros para actualizar datos.",
      tag: "Identidad Camaleón",
    },
  ];

  const benefits = [
    {
      icon: Clock,
      title: "Ahorro de horas administrativas",
      desc: "Tareas que llevaban tardes enteras —como actualizar estados de cuota o responder si hay cancha libre— se resuelven en segundos.",
    },
    {
      icon: Layers,
      title: "Información centralizada en la nube",
      desc: "Comisión directiva, secretaría, cantina y subcomisiones trabajan sobre una única fuente de datos actualizada al instante.",
    },
    {
      icon: BarChart3,
      title: "Control financiero transparente",
      desc: "El presidente y el tesorero visualizan recaudación mensual, efectivo en caja y socios activos desde cualquier lugar.",
    },
    {
      icon: Smartphone,
      title: "100% operativo desde el celular",
      desc: "Sin instalar programas ni comprar equipamiento especial. Funciona en teléfonos, tablets y computadoras.",
    },
  ];

  const faqs = [
    {
      q: "¿Cómo funciona SportCore?",
      a: "Es una plataforma en la nube dividida en dos entornos conectados: un Portal Público con la identidad visual de tu club (para socios y vecinos) y un Panel Administrativo privado para la Comisión Directiva, Secretaría, Cantina y Portería.",
    },
    {
      q: "¿Qué necesito para comenzar?",
      a: "Solo los datos básicos de tu institución (escudo, colores, alias bancario) y el listado actual de socios en Excel o CSV. Nosotros nos encargamos de la configuración inicial e importación del padrón.",
    },
    {
      q: "¿Puedo acceder desde el celular?",
      a: "Sí. Tanto el panel de administración como el escáner de portería QR, el turnero y el carnet digital están diseñados para usarse cómodamente desde cualquier smartphone.",
    },
    {
      q: "¿Cómo se implementa y cuánto demora?",
      a: "La puesta en marcha toma menos de 48 horas. Configuramos el entorno independiente de tu club, migramos tus socios y realizamos una capacitación práctica con tu equipo.",
    },
    {
      q: "¿Cómo funciona el Chatbot con IA en WhatsApp?",
      a: "Es un módulo opcional que se conecta al WhatsApp del club para responder automáticamente consultas de horarios, requisitos para asociarse, estado de cuota y disponibilidad de canchas las 24 horas.",
    },
    {
      q: "¿Qué soporte ofrecen y cuánto cuesta?",
      a: "Brindamos soporte técnico directo y acompañamiento continuo. Contamos con un esquema híbrido accesible para clubes: un costo único de implementación inicial y un abono mensual fijo según los módulos activos. Solicitá una demo para recibir una propuesta a medida.",
    },
  ];

  return (
    <div className="min-h-screen scroll-smooth bg-[#070B14] text-slate-100 selection:bg-emerald-400 selection:text-slate-950">
      {/* NAVBAR COMERCIAL */}
      <header className="sticky top-0 z-40 bg-[#070B14]/85 backdrop-blur-md border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-3">
            <img
              src="/logo-sport.png"
              alt="SportCore"
              className="h-9 w-9 object-contain"
            />
            <div>
              <span className="font-extrabold text-base tracking-tight text-white block leading-none">
                SportCore
              </span>
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                by MB Software
              </span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-xs font-semibold text-slate-300">
            <a href="#problema" className="hover:text-emerald-400 transition">
              Soluciones
            </a>
            <a href="#demo" className="hover:text-emerald-400 transition">
              Operación en Vivo
            </a>
            <a href="#modulos" className="hover:text-emerald-400 transition">
              Módulos
            </a>
            <a href="#vistas" className="hover:text-emerald-400 transition">
              El Sistema
            </a>
            <a
              href="#modalidades"
              className="hover:text-emerald-400 transition"
            >
              Planes
            </a>
            <a href="#faq" className="hover:text-emerald-400 transition">
              Preguntas
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href={buildWaLink(
                "Hola Martín! Vi la web de SportCore y quiero solicitar una demostración para nuestro club.",
              )}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-4 py-2 rounded-xl text-xs font-extrabold transition shadow-lg shadow-emerald-500/20"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Solicitar Demo
            </a>
          </div>
        </div>
      </header>

      {/* A. HERO PRINCIPAL */}
      <section
        id="top"
        className="relative overflow-hidden pt-14 pb-20 md:pt-20 md:pb-28"
      >
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[760px] h-[420px] bg-emerald-500/12 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/25 text-emerald-300 text-xs font-bold">
              <Sparkles className="h-3.5 w-3.5" />
              Plataforma SaaS Multi-Club • MB Software
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[52px] font-extrabold tracking-tight text-white leading-[1.08]">
              Ordená la gestión completa de tu club{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">
                en un solo sistema.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
              Dejá atrás las planillas sueltas, los cruces de horarios y el
              descontrol de cuotas. Centralizá{" "}
              <strong className="text-white">
                socios, carnet QR, turnero de canchas, cantina y portal web
              </strong>{" "}
              con la identidad propia de tu institución.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <a
                href="#contacto"
                className="inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-6 py-3.5 rounded-2xl text-sm font-extrabold transition shadow-xl shadow-emerald-500/20"
              >
                Solicitar una demostración
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#demo"
                className="inline-flex items-center justify-center gap-2 bg-white/[0.06] hover:bg-white/[0.1] border border-white/15 text-white px-6 py-3.5 rounded-2xl text-sm font-bold transition"
              >
                <Play className="h-4 w-4 text-emerald-400" />
                Ver cómo funciona
              </a>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                100% en la nube
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Escudo y colores propios
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Chatbot IA opcional en WhatsApp
              </span>
            </div>
          </div>

          {/* Mockup Realista del Sistema */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl bg-[#0F172A] border border-white/15 shadow-2xl overflow-hidden">
              <div className="bg-[#070B14] px-4 py-3 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                </div>
                <span className="text-[11px] font-mono text-slate-400 bg-white/[0.04] px-3 py-0.5 rounded-md">
                  sportcore.app / panel-club
                </span>
                <span className="text-[10px] font-bold text-emerald-400">
                  EN VIVO
                </span>
              </div>

              <div className="p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-slate-400">
                      Resumen Ejecutivo • Comisión Directiva
                    </p>
                    <h2 className="text-lg font-extrabold text-white">
                      Club Atlético Modelo
                    </h2>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-bold">
                    Cuotas al día: 88%
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-[#070B14] border border-white/10 rounded-2xl p-3.5">
                    <p className="text-[10px] text-slate-400 uppercase font-bold">
                      Socios Activos
                    </p>
                    <p className="text-xl font-extrabold text-white mt-1">
                      412
                    </p>
                    <p className="text-[10px] text-emerald-400 mt-0.5">
                      Padrón sincronizado
                    </p>
                  </div>
                  <div className="bg-[#070B14] border border-white/10 rounded-2xl p-3.5">
                    <p className="text-[10px] text-slate-400 uppercase font-bold">
                      Turnos Hoy
                    </p>
                    <p className="text-xl font-extrabold text-white mt-1">18</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Tenis • Pádel • F5
                    </p>
                  </div>
                  <div className="bg-[#070B14] border border-white/10 rounded-2xl p-3.5">
                    <p className="text-[10px] text-slate-400 uppercase font-bold">
                      Caja Cantina
                    </p>
                    <p className="text-xl font-extrabold text-emerald-400 mt-1">
                      Abierta
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Arqueo en línea
                    </p>
                  </div>
                </div>

                <div className="bg-gradient-to-r from-emerald-500/15 to-teal-500/10 border border-emerald-400/25 rounded-2xl p-4 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                      Carnet Digital & Portería QR
                    </span>
                    <p className="text-sm font-bold text-white">
                      Socio #1048 — Cuota Vigente
                    </p>
                    <p className="text-xs text-slate-300">
                      Validación instantánea desde celular en acceso o pileta
                    </p>
                  </div>
                  <div className="h-12 w-12 rounded-xl bg-white text-slate-950 flex items-center justify-center shrink-0 shadow-md">
                    <QrCode className="h-7 w-7" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* B. PROBLEMA Y SOLUCIÓN */}
      <section
        id="problema"
        className="py-20 bg-[#0B1120] border-y border-white/10"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="max-w-2xl space-y-3">
            <span className="text-xs font-extrabold uppercase tracking-widest text-emerald-400">
              Del desorden operativo al control total
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Diseñado para resolver los problemas reales de cada club
            </h2>
            <p className="text-sm sm:text-base text-slate-400">
              Sabemos cómo trabajan las comisiones directivas y secretarías:
              mucho esfuerzo voluntario que se pierde cuando las herramientas no
              acompañan.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              {
                problem:
                  "Planillas de Excel desactualizadas y cuotas sin seguimiento",
                solution:
                  "Padrón centralizado con estado de cuenta claro. Cada socio consulta su cuota con su DNI y accede a los datos de pago sin llamar a secretaría.",
              },
              {
                problem: "Reservas anotadas en cuadernos o mensajes sueltos",
                solution:
                  "Agenda digital por disciplina que evita superposiciones y permite ver disponibilidad pública en tiempo real con reserva directa por WhatsApp.",
              },
              {
                problem: "Cajas de cantina o eventos sin trazabilidad",
                solution:
                  "Apertura y cierre de caja por jornada con registro de ventas por medio de pago, control de stock y gastos asentados en el momento.",
              },
              {
                problem: "Falta de presencia web o dependencia de terceros",
                solution:
                  "Cada club obtiene su propio portal institucional con escudo, colores, historia y disciplinas autoadministrables desde el panel.",
              },
            ].map((item, idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-[#070B14] border border-white/10 p-6 space-y-3 hover:border-emerald-400/30 transition"
              >
                <div className="text-xs font-bold text-red-300/90 bg-red-500/10 border border-red-500/20 px-3 py-1.5 rounded-lg inline-block">
                  Problema: {item.problem}
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">
                  <strong className="text-emerald-400">
                    Solución SportCore:{" "}
                  </strong>
                  {item.solution}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* C. SIMULACIÓN INTERACTIVA DE OPERACIONES REALES (DOS PANTALLAS EN VIVO) */}
      <section
        id="demo"
        className="max-w-6xl mx-auto px-4 sm:px-6 py-20 scroll-mt-16"
      >
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-400/20 px-3 py-1 rounded-full">
            <ScanLine className="h-3.5 w-3.5" />
            Simulación Interactiva en Vivo
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Probá cómo opera tu club en tiempo real
          </h2>
          <p className="text-sm text-slate-400">
            Hacé clic dentro de cada simulación para ver el control de acceso QR
            en portería y la gestión diaria de canchas y cantina.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* CAPTURA SIMULADA 1: PORTERÍA QR Y CARNET DIGITAL (MÓVIL) */}
          <div className="lg:col-span-5 rounded-3xl bg-[#0F172A] border border-white/15 p-6 shadow-2xl flex flex-col justify-between space-y-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400 block">
                  Simulación 01 • Celular en Portería / Pileta
                </span>
                <h3 className="text-base font-extrabold text-white">
                  Validación de Carnet QR
                </h3>
              </div>
              <div className="inline-flex rounded-lg bg-[#070B14] p-1 border border-white/10 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setQrDemoValid(true)}
                  className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                    qrDemoValid
                      ? "bg-emerald-500 text-slate-950 font-extrabold"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Al día
                </button>
                <button
                  type="button"
                  onClick={() => setQrDemoValid(false)}
                  className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                    !qrDemoValid
                      ? "bg-red-500 text-white font-extrabold"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Deudor
                </button>
              </div>
            </div>

            {/* Marco tipo Smartphone */}
            <div className="mx-auto w-full max-w-[300px] rounded-[28px] bg-[#070B14] border-2 border-white/15 p-4 space-y-4 shadow-inner">
              <div className="flex items-center justify-between text-[11px] text-slate-400 border-b border-white/10 pb-2.5">
                <span className="font-bold text-white">Acceso Predio Sur</span>
                <span className="font-mono text-[10px] text-emerald-400">
                  DNI 36.418.902
                </span>
              </div>

              {qrDemoValid ? (
                <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/50 p-4 text-center space-y-2 transition-all">
                  <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto" />
                  <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                    Ingreso Habilitado
                  </p>
                  <p className="text-sm font-extrabold text-white">
                    Martín Birchenz • Socio #0412
                  </p>
                  <p className="text-[11px] text-slate-300">
                    Categoría: Activo Mayor • Cuota Dic. Paga
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl bg-red-500/15 border border-red-400/50 p-4 text-center space-y-2 transition-all">
                  <XCircle className="h-10 w-10 text-red-400 mx-auto" />
                  <p className="text-xs font-extrabold uppercase tracking-wider text-red-300">
                    Cuota Vencida (2 meses)
                  </p>
                  <p className="text-sm font-extrabold text-white">
                    Diego Rodríguez • Socio #0819
                  </p>
                  <p className="text-[11px] text-slate-300">
                    Saldo pendiente: $24.000 • Derivado a Secretaría
                  </p>
                </div>
              )}

              <div className="bg-white/[0.03] border border-white/10 rounded-xl p-3 flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block">
                    Autogestión del Socio
                  </span>
                  <span className="font-bold text-white">
                    Alias: club.modelo.mp
                  </span>
                </div>
                <span className="text-[10px] font-extrabold bg-white/10 text-emerald-300 px-2.5 py-1 rounded-md">
                  QR Único
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-400 text-center">
              Probá alternar entre{" "}
              <strong className="text-white">Al día</strong> y{" "}
              <strong className="text-white">Deudor</strong> para simular el
              escaneo en puerta.
            </p>
          </div>

          {/* CAPTURA SIMULADA 2: TURNERO DE CANCHAS Y CAJA CANTINA (PANEL WEB) */}
          <div className="lg:col-span-7 rounded-3xl bg-[#0F172A] border border-white/15 p-6 shadow-2xl flex flex-col justify-between space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400 block">
                  Simulación 02 • Panel Administrativo Web
                </span>
                <h3 className="text-base font-extrabold text-white">
                  Agenda de Canchas y Caja Diaria
                </h3>
              </div>

              <div className="inline-flex rounded-xl bg-[#070B14] p-1 border border-white/10 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setOpsTab("turnos")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition cursor-pointer ${
                    opsTab === "turnos"
                      ? "bg-emerald-500 text-slate-950 font-extrabold"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <CalendarDays className="h-3.5 w-3.5" />
                  Turnos Hoy
                </button>
                <button
                  type="button"
                  onClick={() => setOpsTab("cantina")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition cursor-pointer ${
                    opsTab === "cantina"
                      ? "bg-emerald-500 text-slate-950 font-extrabold"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Receipt className="h-3.5 w-3.5" />
                  Caja Cantina
                </button>
              </div>
            </div>

            {opsTab === "turnos" ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400 px-1">
                  <span>Grilla en vivo • Cancha Pádel 1 & Fútbol 5</span>
                  <span className="text-emerald-400 font-bold">
                    Tarifa Socio aplicada (-20%)
                  </span>
                </div>

                {[
                  {
                    time: "18:00 - 19:30",
                    court: "Pádel Cristal 1",
                    player: "Lucas Gómez (Socio)",
                    price: "$12.000",
                    status: "Confirmado",
                    badge:
                      "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
                  },
                  {
                    time: "19:30 - 21:00",
                    court: "Pádel Cristal 1",
                    player: "Horario Disponible",
                    price: "Reservar vía WA",
                    status: "Libre",
                    badge: "bg-sky-500/15 text-sky-300 border-sky-400/30",
                  },
                  {
                    time: "21:00 - 22:00",
                    court: "Fútbol 5 Techada",
                    player: "Equipo Los Pinos (Invitado)",
                    price: "$28.000",
                    status: "Señado 50%",
                    badge: "bg-amber-500/15 text-amber-300 border-amber-400/30",
                  },
                ].map((slot, i) => (
                  <div
                    key={i}
                    className="rounded-2xl bg-[#070B14] border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-extrabold text-emerald-400">
                          {slot.time}
                        </span>
                        <span className="text-xs text-slate-500">•</span>
                        <span className="text-xs font-bold text-slate-300">
                          {slot.court}
                        </span>
                      </div>
                      <p className="text-sm font-extrabold text-white">
                        {slot.player}
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3">
                      <span className="text-xs font-bold text-slate-300">
                        {slot.price}
                      </span>
                      <span
                        className={`text-[11px] font-extrabold px-2.5 py-1 rounded-lg border ${slot.badge}`}
                      >
                        {slot.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-2xl bg-[#070B14] border border-white/10 p-3.5">
                    <span className="text-[10px] uppercase font-bold text-slate-400">
                      Efectivo en Caja
                    </span>
                    <p className="text-lg font-extrabold text-white mt-1">
                      $84.500
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#070B14] border border-white/10 p-3.5">
                    <span className="text-[10px] uppercase font-bold text-slate-400">
                      Transferencias
                    </span>
                    <p className="text-lg font-extrabold text-emerald-400 mt-1">
                      $112.000
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#070B14] border border-white/10 p-3.5">
                    <span className="text-[10px] uppercase font-bold text-slate-400">
                      Gastos / Proveed.
                    </span>
                    <p className="text-lg font-extrabold text-red-300 mt-1">
                      -$18.000
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#070B14] border border-white/10 p-4 space-y-2.5 text-xs">
                  <div className="flex justify-between items-center border-b border-white/10 pb-2">
                    <span className="font-bold text-white">
                      Últimos movimientos del turno • Buffet Central
                    </span>
                    <span className="text-emerald-400 font-bold">
                      Caja #14 Abierta
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Ticket #108 • 2 Gatorade + 1 Agua</span>
                    <span className="font-bold text-white">+$6.500 (MP)</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Ticket #107 • 4 Choripanes + Gaseosa 2L</span>
                    <span className="font-bold text-white">
                      +$15.000 (Efectivo)
                    </span>
                  </div>
                  <div className="flex justify-between text-red-300">
                    <span>Egreso • Compra hielo y panadería</span>
                    <span className="font-bold">-$18.000 (Efectivo)</span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-1 text-xs text-slate-400">
              <span>Datos sincronizados en tiempo real con Tesorería</span>
              <a
                href="#contacto"
                className="inline-flex items-center gap-1 text-emerald-400 font-extrabold hover:underline"
              >
                Probar demo guiada <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* D. FUNCIONALIDADES PRINCIPALES */}
      <section
        id="modulos"
        className="py-20 bg-[#0B1120] border-y border-white/10"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="max-w-2xl space-y-3">
            <span className="text-xs font-extrabold uppercase tracking-widest text-emerald-400">
              Suite Modular Completa
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Todo lo que tu institución necesita en una plataforma
            </h2>
            <p className="text-sm sm:text-base text-slate-400">
              Activá los módulos que tu club utiliza hoy y sumá nuevas
              herramientas a medida que crecen tus disciplinas.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {modules.map((mod, idx) => {
              const Icon = mod.icon;
              return (
                <div
                  key={idx}
                  className="rounded-2xl bg-[#070B14] border border-white/10 p-6 flex flex-col justify-between space-y-5 hover:border-emerald-400/35 transition"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="h-11 w-11 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-400 flex items-center justify-center">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-white/[0.04] px-2.5 py-1 rounded-md">
                        {mod.tag}
                      </span>
                    </div>
                    <h3 className="text-lg font-extrabold text-white">
                      {mod.title}
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {mod.desc}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-white/10 text-xs font-semibold text-emerald-300">
                    ✓ {mod.benefit}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Destacado Chatbot IA en WhatsApp */}
          <div className="rounded-3xl bg-gradient-to-r from-emerald-500/15 via-[#0F172A] to-teal-500/10 border border-emerald-400/30 p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="flex items-start gap-4 max-w-2xl">
              <div className="h-12 w-12 rounded-2xl bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0">
                <Bot className="h-6 w-6" />
              </div>
              <div className="space-y-1.5">
                <span className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-400">
                  Módulo Opcional • Inteligencia Artificial
                </span>
                <h3 className="text-xl font-extrabold text-white">
                  Asistente Virtual IA integrado al WhatsApp del club
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Automatizá la atención al socio las 24 horas: responde
                  consultas sobre horarios de actividades, requisitos de
                  inscripción, estado de cuota por DNI y disponibilidad de
                  canchas, derivando a secretaría solo los casos especiales.
                </p>
              </div>
            </div>

            <a
              href={buildWaLink(
                "Hola Martín! Quiero consultar cómo funciona el Chatbot con IA en WhatsApp para clubes.",
              )}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 bg-white text-slate-950 hover:bg-emerald-400 px-5 py-3 rounded-xl text-xs font-extrabold transition shrink-0"
            >
              Consultar módulo IA
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      {/* E. BENEFICIOS CONCRETOS */}
      <section className="py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-extrabold uppercase tracking-widest text-emerald-400">
              Impacto en la gestión diaria
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Qué gana la Comisión Directiva desde el primer día
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {benefits.map((b, idx) => {
              const Icon = b.icon;
              return (
                <div
                  key={idx}
                  className="rounded-2xl bg-[#0F172A] border border-white/10 p-6 space-y-3"
                >
                  <div className="h-10 w-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-extrabold text-base text-white">
                    {b.title}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {b.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* F. EXPERIENCIA VISUAL DEL PRODUCTO */}
      <section
        id="vistas"
        className="py-20 bg-[#0B1120] border-y border-white/10"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="text-xs font-extrabold uppercase tracking-widest text-emerald-400">
                Experiencia Visual
              </span>
              <h2 className="text-3xl font-extrabold text-white tracking-tight">
                Un entorno claro para dirigentes y socios
              </h2>
            </div>

            <div className="inline-flex p-1 rounded-xl bg-[#070B14] border border-white/10">
              {[
                { id: "admin", label: "Panel Directivo" },
                { id: "portal", label: "Portal Camaleón" },
                { id: "mobile", label: "Acceso QR Móvil" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActivePreview(tab.id)}
                  className={`px-4 py-2 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                    activePreview === tab.id
                      ? "bg-emerald-500 text-slate-950"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-3xl bg-[#070B14] border border-white/15 p-6 sm:p-8">
            {activePreview === "admin" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 space-y-4">
                  <span className="text-xs font-bold text-emerald-400 uppercase">
                    Panel Administrativo
                  </span>
                  <h3 className="text-2xl font-extrabold text-white">
                    Control por roles para Secretaría, Cantina y Subcomisiones
                  </h3>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Cada área accede únicamente a los módulos que le
                    corresponden. El tesorero audita ingresos y el encargado de
                    cancha gestiona sus turnos sin interferir con otras
                    disciplinas.
                  </p>
                  <ul className="space-y-2 text-xs text-slate-300">
                    <li>✓ Cobro de cuotas adelantadas en 1 clic</li>
                    <li>✓ Reporte de errores al importar planillas Excel</li>
                    <li>✓ Historial de movimientos y cierres de caja</li>
                  </ul>
                </div>
                <div className="lg:col-span-7 bg-[#0F172A] border border-white/10 rounded-2xl p-5 space-y-3">
                  <div className="flex justify-between items-center border-b border-white/10 pb-3">
                    <span className="text-xs font-bold text-white">
                      Padrón de Socios • Vista Secretaría
                    </span>
                    <span className="text-[11px] bg-emerald-500 text-slate-950 font-extrabold px-2.5 py-1 rounded-lg">
                      + Importar Excel (.xlsx)
                    </span>
                  </div>
                  {[
                    {
                      name: "Gómez, Lucas",
                      cat: "Activo Mayor",
                      status: "Al día",
                      ok: true,
                    },
                    {
                      name: "Fernández, Sofía",
                      cat: "Cadete Tenis",
                      status: "Al día",
                      ok: true,
                    },
                    {
                      name: "Martínez, Diego",
                      cat: "Grupo Familiar",
                      status: "Deudor",
                      ok: false,
                    },
                  ].map((row, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between bg-[#070B14] px-4 py-3 rounded-xl border border-white/5 text-xs"
                    >
                      <div>
                        <p className="font-bold text-white">{row.name}</p>
                        <p className="text-slate-400 text-[11px]">{row.cat}</p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full font-bold text-[11px] ${
                          row.ok
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-red-500/15 text-red-300"
                        }`}
                      >
                        {row.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activePreview === "portal" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 space-y-4">
                  <span className="text-xs font-bold text-emerald-400 uppercase">
                    Arquitectura Multi-Tenant Camaleón
                  </span>
                  <h3 className="text-2xl font-extrabold text-white">
                    La web adopta automáticamente los colores y el escudo de tu
                    club
                  </h3>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Tus socios no sienten que entran a un software genérico: ven
                    el nombre, la historia, las fotos de sus disciplinas y la
                    paleta oficial de su institución.
                  </p>
                </div>
                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-2xl overflow-hidden border border-white/15 bg-white text-slate-900">
                    <div className="bg-red-700 text-white p-4">
                      <p className="text-[10px] uppercase opacity-80">
                        Ejemplo Club A
                      </p>
                      <p className="font-extrabold text-base">
                        Club Atlético Rojo
                      </p>
                    </div>
                    <div className="p-4 space-y-2 text-xs">
                      <p className="font-semibold">
                        ✓ Paleta Roja & Blanca aplicada
                      </p>
                      <p className="text-slate-600">
                        Carnet Digital, Historia y Turnero de Fútbol/Tenis.
                      </p>
                    </div>
                  </div>
                  <div className="rounded-2xl overflow-hidden border border-white/15 bg-white text-slate-900">
                    <div className="bg-blue-900 text-white p-4">
                      <p className="text-[10px] uppercase opacity-80">
                        Ejemplo Club B
                      </p>
                      <p className="font-extrabold text-base">
                        Club Social Azul y Oro
                      </p>
                    </div>
                    <div className="p-4 space-y-2 text-xs">
                      <p className="font-semibold">
                        ✓ Paleta Azul & Oro aplicada
                      </p>
                      <p className="text-slate-600">
                        Portal institucional independiente con dominio propio.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activePreview === "mobile" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 space-y-4">
                  <span className="text-xs font-bold text-emerald-400 uppercase">
                    Interfaz Móvil
                  </span>
                  <h3 className="text-2xl font-extrabold text-white">
                    Carnet Digital en el bolsillo del socio y escáner en
                    portería
                  </h3>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    El socio muestra su QR desde el celular al ingresar al
                    predio o a la pileta. El encargado escanea o ingresa el DNI
                    y obtiene la validación al instante.
                  </p>
                </div>
                <div className="lg:col-span-7 flex justify-center">
                  <div className="w-72 rounded-3xl bg-[#0F172A] border-2 border-white/15 p-5 space-y-4 shadow-xl">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-white">
                        Portería / Pileta
                      </span>
                      <span className="text-[10px] text-emerald-400 font-bold">
                        QR ACTIVO
                      </span>
                    </div>
                    <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400 p-4 text-center space-y-1">
                      <CheckCircle2 className="h-8 w-8 text-emerald-400 mx-auto" />
                      <p className="text-xs font-extrabold text-emerald-300 uppercase">
                        Acceso Habilitado
                      </p>
                      <p className="text-[11px] text-white font-semibold">
                        Cuota al día • Socio Activo
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* G. MODALIDADES Y PERSONALIZACIÓN */}
      <section id="modalidades" className="py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-extrabold uppercase tracking-widest text-emerald-400">
              Implementación Flexible
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Modalidades adaptadas a cada institución
            </h2>
            <p className="text-sm text-slate-400">
              Cada club cuenta con su entorno de datos totalmente aislado,
              usuarios ilimitados y posibilidad de personalización estética.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <div className="rounded-3xl bg-[#0F172A] border border-white/10 p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Modalidad Estándar
                </span>
                <h3 className="text-2xl font-extrabold text-white">
                  Club Gestión + Portal Base
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Ideal para clubes que buscan ordenar rápidamente el padrón de
                  socios, las cuotas, los turnos de canchas y la cantina.
                </p>
                <ul className="space-y-2.5 text-xs text-slate-200 pt-2">
                  <li>✓ Panel administrativo completo con usuarios por rol</li>
                  <li>
                    ✓ Portal público con escudo, colores y Carnet Digital QR
                  </li>
                  <li>✓ Importación inicial de padrón desde Excel</li>
                  <li>✓ Alojamiento en la nube, backups y soporte técnico</li>
                </ul>
              </div>
              <a
                href={buildWaLink(
                  "Hola Martín! Me interesa conocer los valores de la Modalidad Estándar de SportCore para nuestro club.",
                )}
                target="_blank"
                rel="noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/15 text-white py-3 rounded-xl text-xs font-extrabold transition"
              >
                Consultar esta modalidad
              </a>
            </div>

            <div className="rounded-3xl bg-gradient-to-b from-emerald-500/15 to-[#0F172A] border-2 border-emerald-400/50 p-8 flex flex-col justify-between space-y-6 relative">
              <span className="absolute -top-3 right-6 bg-emerald-500 text-slate-950 text-[10px] font-extrabold uppercase px-3 py-1 rounded-full">
                Más elegido
              </span>
              <div className="space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Modalidad Institucional Pro
                </span>
                <h3 className="text-2xl font-extrabold text-white">
                  Gestión + Web Institucional + Dominio
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Pensado para clubes que desean renovar su presencia
                  institucional con dominio propio (.com.ar / .org.ar) y
                  secciones personalizadas.
                </p>
                <ul className="space-y-2.5 text-xs text-slate-100 pt-2">
                  <li>✓ Todo lo incluido en la Modalidad Estándar</li>
                  <li>
                    ✓ Web institucional con Historia, Galería de Disciplinas y
                    FAQs
                  </li>
                  <li>✓ Configuración de dominio propio y certificado SSL</li>
                  <li>✓ Posibilidad de sumar Chatbot IA en WhatsApp</li>
                </ul>
              </div>
              <a
                href={buildWaLink(
                  "Hola Martín! Me interesa la Modalidad Institucional Pro de SportCore con dominio propio.",
                )}
                target="_blank"
                rel="noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 py-3 rounded-xl text-xs font-extrabold transition shadow-lg shadow-emerald-500/20"
              >
                Solicitar propuesta Pro
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* H. PREGUNTAS FRECUENTES */}
      <section id="faq" className="py-20 bg-[#0B1120] border-y border-white/10">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="text-center space-y-2">
            <span className="text-xs font-extrabold uppercase tracking-widest text-emerald-400">
              Dudas habituales
            </span>
            <h2 className="text-3xl font-extrabold text-white tracking-tight">
              Preguntas Frecuentes
            </h2>
          </div>

          <div className="space-y-3">
            {faqs.map((item, idx) => (
              <details
                key={idx}
                className="group rounded-2xl bg-[#070B14] border border-white/10 p-5"
              >
                <summary className="font-bold text-sm text-white cursor-pointer flex items-center justify-between gap-4 list-none">
                  <span>{item.q}</span>
                  <ChevronDown className="h-4 w-4 text-emerald-400 shrink-0 group-open:rotate-180 transition" />
                </summary>
                <p className="text-xs sm:text-sm text-slate-400 mt-3 leading-relaxed">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* I. CTA FINAL + FORMULARIO DE CONVERSIÓN */}
      <section id="contacto" className="py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-5">
            <span className="text-xs font-extrabold uppercase tracking-widest text-emerald-400">
              Contacto Directo
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Probá SportCore con el escudo de tu club
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Coordinemos una demostración breve sin compromiso para que la
              Comisión Directiva vea cómo funciona el sistema aplicado a la
              realidad de su institución.
            </p>

            <div className="space-y-3 pt-2 text-sm">
              <a
                href={buildWaLink(
                  "Hola Martín! Quiero coordinar una demostración de SportCore para nuestro club.",
                )}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 hover:bg-emerald-500/20 transition font-bold"
              >
                <MessageCircle className="h-5 w-5 shrink-0" />
                <div>
                  <span className="block text-[11px] uppercase text-emerald-400">
                    WhatsApp Comercial Directo
                  </span>
                  <span>{WHATSAPP_DISPLAY}</span>
                </div>
              </a>

              <a
                href={`mailto:${EMAIL_CONTACT}?subject=Consulta%20SportCore%20-%20MB%20Software`}
                className="flex items-center gap-3 p-4 rounded-2xl bg-[#0F172A] border border-white/10 text-slate-200 hover:border-white/25 transition text-xs font-semibold"
              >
                <Mail className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>{EMAIL_CONTACT}</span>
              </a>

              <a
                href={`https://instagram.com/${INSTAGRAM_HANDLE}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 p-4 rounded-2xl bg-[#0F172A] border border-white/10 text-slate-200 hover:border-white/25 transition text-xs font-semibold"
              >
                <InstagramIcon className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>@{INSTAGRAM_HANDLE}</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#0F172A] border border-white/15 rounded-3xl p-6 sm:p-8 shadow-2xl">
            <h3 className="text-xl font-extrabold text-white mb-1">
              Solicitar demostración personalizada
            </h3>
            <p className="text-xs text-slate-400 mb-6">
              Completá estos datos y abrimos la conversación directa con toda la
              información lista.
            </p>

            {leadSent && (
              <div className="mb-5 p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 text-xs text-emerald-200 font-semibold">
                ✓ ¡Listo! Se abrió WhatsApp con los datos de tu club para
                coordinar la demostración.
              </div>
            )}

            <form onSubmit={handleLeadSubmit} className="space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Nombre del Club / Institución *
                  </label>
                  <input
                    required
                    value={leadForm.clubName}
                    onChange={(e) =>
                      setLeadForm({ ...leadForm, clubName: e.target.value })
                    }
                    placeholder="Ej: Club Atlético..."
                    className="w-full rounded-xl bg-[#070B14] border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Tu Nombre y Cargo *
                  </label>
                  <input
                    required
                    value={leadForm.contactName}
                    onChange={(e) =>
                      setLeadForm({ ...leadForm, contactName: e.target.value })
                    }
                    placeholder="Ej: Juan Pérez (Tesorero)"
                    className="w-full rounded-xl bg-[#070B14] border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Ciudad / Provincia *
                  </label>
                  <input
                    required
                    value={leadForm.city}
                    onChange={(e) =>
                      setLeadForm({ ...leadForm, city: e.target.value })
                    }
                    placeholder="Ej: Nogoyá, Entre Ríos"
                    className="w-full rounded-xl bg-[#070B14] border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Cantidad aproximada de socios
                  </label>
                  <select
                    value={leadForm.membersApprox}
                    onChange={(e) =>
                      setLeadForm({
                        ...leadForm,
                        membersApprox: e.target.value,
                      })
                    }
                    className="w-full rounded-xl bg-[#070B14] border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-400"
                  >
                    <option value="Menos de 100 socios">
                      Menos de 100 socios
                    </option>
                    <option value="100 - 300 socios">100 - 300 socios</option>
                    <option value="300 - 800 socios">300 - 800 socios</option>
                    <option value="Más de 800 socios">Más de 800 socios</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  ¿Qué área te interesa priorizar? (Opcional)
                </label>
                <textarea
                  rows="3"
                  value={leadForm.message}
                  onChange={(e) =>
                    setLeadForm({ ...leadForm, message: e.target.value })
                  }
                  placeholder="Ej: Cobro de cuotas, turnos de tenis/pádel, cantina o web institucional..."
                  className="w-full rounded-xl bg-[#070B14] border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                />
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 py-3.5 rounded-xl text-sm font-extrabold transition shadow-lg shadow-emerald-500/20 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                Enviar consulta y solicitar demo
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* J. FOOTER */}
      <footer className="bg-[#050810] border-t border-white/10 py-10 text-xs text-slate-400">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <img
              src="/logo-sport.png"
              alt="SportCore"
              className="h-8 w-8 object-contain"
            />
            <div>
              <p className="font-extrabold text-white">
                SportCore — Gestión Integral para Clubes
              </p>
              <p>
                Un producto desarrollado por{" "}
                <a
                  href={AGENCY_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="text-emerald-400 hover:underline font-semibold"
                >
                  MB Software
                </a>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5">
            <a
              href={AGENCY_URL}
              target="_blank"
              rel="noreferrer"
              className="hover:text-white transition"
            >
              mbsoftware.com.ar
            </a>
            <a
              href={`mailto:${EMAIL_CONTACT}`}
              className="hover:text-white transition"
            >
              {EMAIL_CONTACT}
            </a>
            <a
              href={`https://instagram.com/${INSTAGRAM_HANDLE}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-white transition"
            >
              <InstagramIcon className="h-3.5 w-3.5" /> @{INSTAGRAM_HANDLE}
            </a>
            <Link
              to="/login"
              className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-300 transition"
            >
              <Lock className="h-3 w-3" /> Acceso Clientes
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
