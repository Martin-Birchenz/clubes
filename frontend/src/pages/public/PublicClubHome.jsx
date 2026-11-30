import { Link } from "react-router-dom";
import {
  Calendar,
  QrCode,
  MapPin,
  MessageCircle,
  ChevronDown,
  ShieldCheck,
  Trophy,
  Users,
  ArrowRight,
  Clock,
  Sparkles,
} from "lucide-react";
import { useTenant } from "../../context/TenantContext";

export default function PublicClubHome() {
  const { tenant, theme, flags, contact, institutional } = useTenant();

  const heroBg =
    theme?.heroBannerUrl ||
    "https://images.unsplash.com/photo-1518605368461-1ee7e33f2685?auto=format&fit=crop&w=1600&q=80";

  const secretaryWaUrl = contact?.whatsappSecretary
    ? `https://wa.me/${contact.whatsappSecretary.replace(/\D/g, "")}?text=${encodeURIComponent(
        `Hola ${tenant.shortName}! Quisiera hacer una consulta desde el portal web del club.`,
      )}`
    : null;

  const joinClubWaUrl = contact?.whatsappSecretary
    ? `https://wa.me/${contact.whatsappSecretary.replace(/\D/g, "")}?text=${encodeURIComponent(
        `Hola ${tenant.shortName}! Quiero información y requisitos para asociarme al club.`,
      )}`
    : null;

  return (
    <div className="space-y-14 sm:space-y-20 pb-8">
      {/* 1. HERO INSTITUCIONAL DE ALTO IMPACTO */}
      <section
        className="relative rounded-3xl overflow-hidden text-white min-h-[68vh] flex items-center px-6 sm:px-12 lg:px-16 py-14 shadow-2xl bg-cover bg-center"
        style={{
          backgroundImage: `linear-gradient(125deg, rgba(7,11,20,0.92) 0%, rgba(7,11,20,0.68) 55%, rgba(7,11,20,0.85) 100%), url("${heroBg}")`,
        }}
      >
        <div className="max-w-3xl space-y-6 relative z-10">
          <div className="flex flex-wrap items-center gap-2.5">
            {institutional?.foundedYear && (
              <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest font-extrabold px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20">
                <Trophy className="h-3.5 w-3.5" />
                Fundado en {institutional.foundedYear}
              </span>
            )}
            {tenant.city && (
              <span className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-full bg-black/40 border border-white/15 text-white/90">
                <MapPin className="h-3.5 w-3.5" />
                {tenant.city}
              </span>
            )}
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.06]">
            {tenant.name}
          </h1>

          <p className="text-base sm:text-xl text-white/90 font-medium leading-relaxed max-w-2xl">
            {institutional?.heroSubtitle ||
              "Pasión, deporte y sentido de pertenencia. Gestioná tu cuota social, descargá tu carnet digital con QR y reservá tu cancha online."}
          </p>

          <div className="flex flex-col sm:flex-row gap-3.5 pt-2">
            {flags.hasMemberships && (
              <Link
                to={`/c/${tenant.slug}/mi-carnet`}
                className="inline-flex items-center justify-center gap-2.5 bg-secondary text-white px-7 py-4 rounded-2xl font-extrabold text-sm hover:opacity-95 transition shadow-xl"
              >
                <QrCode className="h-5 w-5" />
                Mi Carnet / Pagar Cuota
              </Link>
            )}
            {flags.hasBookings && (
              <Link
                to={`/c/${tenant.slug}/turnos`}
                className="inline-flex items-center justify-center gap-2.5 bg-white text-primary px-7 py-4 rounded-2xl font-extrabold text-sm hover:bg-slate-100 transition shadow-xl"
              >
                <Calendar className="h-5 w-5" />
                Reservar Cancha
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* 2. BARRA DE SERVICIOS Y ACCESOS RÁPIDOS AL SOCIO */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5 -mt-6 sm:-mt-10 relative z-20 px-1 sm:px-4">
        {flags.hasMemberships && (
          <Link
            to={`/c/${tenant.slug}/mi-carnet`}
            className="group bg-white rounded-2xl p-6 border border-slate-200/90 shadow-lg hover:-translate-y-1 transition flex flex-col justify-between space-y-4"
          >
            <div className="flex items-start justify-between">
              <div className="h-12 w-12 rounded-2xl bg-primary text-white flex items-center justify-center shadow-sm">
                <QrCode className="h-6 w-6" />
              </div>
              <ArrowRight className="h-5 w-5 text-slate-400 group-hover:text-primary group-hover:translate-x-1 transition" />
            </div>
            <div>
              <h2 className="font-extrabold text-lg text-slate-900">
                Carnet Digital QR
              </h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Ingresá con tu DNI para ver tu credencial digital habilitada y
                consultar el estado de tu cuota social.
              </p>
            </div>
          </Link>
        )}

        {flags.hasBookings && (
          <Link
            to={`/c/${tenant.slug}/turnos`}
            className="group bg-white rounded-2xl p-6 border border-slate-200/90 shadow-lg hover:-translate-y-1 transition flex flex-col justify-between space-y-4"
          >
            <div className="flex items-start justify-between">
              <div className="h-12 w-12 rounded-2xl bg-secondary text-white flex items-center justify-center shadow-sm">
                <Calendar className="h-6 w-6" />
              </div>
              <ArrowRight className="h-5 w-5 text-slate-400 group-hover:text-secondary group-hover:translate-x-1 transition" />
            </div>
            <div>
              <h2 className="font-extrabold text-lg text-slate-900">
                Turnero Online
              </h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Consultá la disponibilidad de nuestras canchas e instalaciones
                en tiempo real y reservá tu horario.
              </p>
            </div>
          </Link>
        )}

        <a
          href={joinClubWaUrl || "#contacto-club"}
          target={joinClubWaUrl ? "_blank" : undefined}
          rel="noreferrer"
          className="group bg-white rounded-2xl p-6 border border-slate-200/90 shadow-lg hover:-translate-y-1 transition flex flex-col justify-between space-y-4"
        >
          <div className="flex items-start justify-between">
            <div className="h-12 w-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
              <Users className="h-6 w-6" />
            </div>
            <ArrowRight className="h-5 w-5 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-1 transition" />
          </div>
          <div>
            <h2 className="font-extrabold text-lg text-slate-900">
              Asociate al Club
            </h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Formá parte de nuestra familia deportiva. Conocé las categorías,
              aranceles y beneficios para socios.
            </p>
          </div>
        </a>
      </section>

      {/* 3. HISTORIA E IDENTIDAD INSTITUCIONAL */}
      <section className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-secondary">
              <Sparkles className="h-4 w-4" />
              Nuestra Identidad
            </div>

            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {institutional?.historyTitle ||
                `Historia y Valores de ${tenant.shortName}`}
            </h2>

            <p className="text-slate-700 leading-relaxed whitespace-pre-line text-sm sm:text-base">
              {institutional?.historyText ||
                `${tenant.name} es un espacio de encuentro deportivo, social y formativo para toda la comunidad. Trabajamos día a día para brindar instalaciones de calidad y fomentar el compañerismo en cada disciplina.`}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
              {institutional?.foundedYear && (
                <div>
                  <span className="text-2xl font-extrabold text-primary block">
                    {institutional.foundedYear}
                  </span>
                  <span className="text-xs text-slate-500 font-semibold">
                    Año de fundación
                  </span>
                </div>
              )}
              <div>
                <span className="text-2xl font-extrabold text-primary block">
                  {institutional?.disciplines?.length || "Múltiples"}
                </span>
                <span className="text-xs text-slate-500 font-semibold">
                  Disciplinas activas
                </span>
              </div>
              <div>
                <span className="text-2xl font-extrabold text-secondary block">
                  100%
                </span>
                <span className="text-xs text-slate-500 font-semibold">
                  Pasión y comunidad
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-slate-100 min-h-[280px] relative">
            <img
              src={institutional?.historyImageUrl || heroBg}
              alt={tenant.name}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 4. DISCIPLINAS DEPORTIVAS DEL CLUB */}
      {institutional?.disciplines?.length > 0 && (
        <section className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-secondary">
                Deporte y Formación
              </span>
              <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
                Nuestras Disciplinas
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 max-w-md">
              Actividades recreativas y competitivas abiertas a socios y vecinos
              de todas las edades.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {institutional.disciplines.map((disc) => (
              <div
                key={disc.id}
                className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-xl hover:-translate-y-1 transition duration-300 flex flex-col"
              >
                {disc.image_url ? (
                  <div className="relative h-52 overflow-hidden">
                    <img
                      src={disc.image_url}
                      alt={disc.name}
                      className="w-full h-full object-cover hover:scale-105 transition duration-500"
                    />
                  </div>
                ) : (
                  <div className="h-36 bg-primary text-white p-6 flex items-end">
                    <Trophy className="h-8 w-8 text-white/30" />
                  </div>
                )}

                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <h3 className="text-xl font-extrabold text-slate-900">
                      {disc.name}
                    </h3>
                    {disc.description && (
                      <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                        {disc.description}
                      </p>
                    )}
                  </div>

                  {disc.schedule_info && (
                    <div className="pt-3 border-t border-slate-100 flex items-center gap-2 text-xs font-bold text-primary">
                      <Clock className="h-4 w-4 text-secondary shrink-0" />
                      <span>{disc.schedule_info}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5. BANNER DE MEMBRESÍA / BENEFICIOS */}
      <section className="rounded-3xl bg-primary text-white p-8 sm:p-12 shadow-xl relative overflow-hidden">
        <div className="max-w-3xl space-y-4 relative z-10">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest bg-white/15 px-3 py-1 rounded-full">
            <ShieldCheck className="h-4 w-4" /> Comunidad {tenant.shortName}
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Disfrutá de todos los beneficios de ser socio
          </h2>
          <p className="text-sm sm:text-base text-white/85 leading-relaxed">
            Accedé a tarifas preferenciales en alquiler de canchas, ingreso ágil
            con tu carnet digital QR y participación en todas las actividades
            sociales y deportivas de la institución.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            {joinClubWaUrl && (
              <a
                href={joinClubWaUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-6 py-3.5 rounded-2xl font-extrabold text-sm transition shadow-lg"
              >
                <MessageCircle className="h-4 w-4" /> Quiero Asociarme
              </a>
            )}
            {flags.hasMemberships && (
              <Link
                to={`/c/${tenant.slug}/mi-carnet`}
                className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 text-white px-6 py-3.5 rounded-2xl font-bold text-sm transition"
              >
                Ya soy socio — Ver mi Carnet
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* 6. PREGUNTAS FRECUENTES (FAQs) */}
      {institutional?.faqs?.length > 0 && (
        <section className="max-w-3xl mx-auto space-y-6">
          <div className="text-center space-y-1.5">
            <span className="text-xs font-extrabold uppercase tracking-widest text-secondary">
              Información Útil
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900">
              Preguntas Frecuentes
            </h2>
          </div>

          <div className="space-y-3">
            {institutional.faqs.map((faq) => (
              <details
                key={faq.id}
                className="group bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs"
              >
                <summary className="font-bold text-sm sm:text-base text-slate-900 cursor-pointer flex items-center justify-between gap-4 list-none">
                  <span>{faq.question}</span>
                  <ChevronDown className="h-4 w-4 text-primary shrink-0 group-open:rotate-180 transition" />
                </summary>
                <p className="text-xs sm:text-sm text-slate-600 mt-3 leading-relaxed">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>
      )}

      {/* 7. SEDE Y CONTACTO DIRECTO */}
      <section
        id="contacto-club"
        className="bg-white border border-slate-200 rounded-3xl p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xs"
      >
        <div className="space-y-2">
          <span className="text-xs font-extrabold uppercase tracking-widest text-secondary">
            Atención al Socio
          </span>
          <h3 className="text-2xl font-extrabold text-slate-900">
            ¿Tenés alguna consulta para Secretaría?
          </h3>
          {institutional?.address && (
            <p className="text-sm text-slate-600 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary shrink-0" />
              {institutional.address}
              {tenant.city ? `, ${tenant.city}` : ""}
            </p>
          )}
        </div>

        {secretaryWaUrl && (
          <a
            href={secretaryWaUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3.5 rounded-2xl font-extrabold text-sm transition shrink-0 shadow-md"
          >
            <MessageCircle className="h-4 w-4" /> Escribir por WhatsApp
          </a>
        )}
      </section>
    </div>
  );
}
