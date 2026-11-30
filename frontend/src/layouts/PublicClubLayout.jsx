import { useState } from "react";
import { Outlet, Link, NavLink } from "react-router-dom";
import {
  QrCode,
  Calendar,
  Home,
  Lock,
  Menu,
  X,
  MapPin,
  MessageCircle,
} from "lucide-react";
import { TenantProvider, useTenant } from "../context/TenantContext";

function ClubShell() {
  const { tenant, theme, flags, contact, institutional, loading, error } =
    useTenant();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-3">
        <div className="h-11 w-11 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
          Cargando portal institucional...
        </p>
      </div>
    );
  }

  if (error || !tenant) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-slate-50">
        <h1 className="text-2xl font-extrabold text-slate-900 mb-2">
          Portal no disponible
        </h1>
        <p className="text-sm text-slate-600 max-w-md">
          {error ||
            "El club solicitado no existe o se encuentra en mantenimiento."}
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* HEADER CAMALEÓN INSTITUCIONAL */}
      <header className="sticky top-0 z-40 bg-primary text-white shadow-lg border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-4">
          <Link
            to={`/c/${tenant.slug}`}
            className="flex items-center gap-3.5 min-w-0"
          >
            {theme?.logoUrl ? (
              <img
                src={theme.logoUrl}
                alt={tenant.name}
                className="h-11 w-11 sm:h-12 sm:w-12 object-contain rounded-2xl bg-white p-1.5 shadow-md shrink-0"
              />
            ) : (
              <div className="h-11 w-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center font-extrabold text-lg shrink-0">
                {tenant.shortName?.charAt(0) || "C"}
              </div>
            )}
            <div className="min-w-0">
              <span className="font-extrabold text-base sm:text-xl tracking-tight block truncate leading-tight">
                {tenant.name}
              </span>
              {tenant.city && (
                <span className="text-[11px] text-white/75 hidden sm:block">
                  {tenant.city}
                  {tenant.province ? `, ${tenant.province}` : ""}
                </span>
              )}
            </div>
          </Link>

          {/* Navegación Desktop */}
          <nav className="hidden md:flex items-center gap-2 text-sm font-bold">
            <NavLink
              to={`/c/${tenant.slug}`}
              end
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition ${
                  isActive
                    ? "bg-white/20 text-white"
                    : "text-white/85 hover:bg-white/10 hover:text-white"
                }`
              }
            >
              <Home className="h-4 w-4" /> Inicio
            </NavLink>

            {flags.hasMemberships && (
              <NavLink
                to={`/c/${tenant.slug}/mi-carnet`}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "text-white/85 hover:bg-white/10 hover:text-white"
                  }`
                }
              >
                <QrCode className="h-4 w-4" /> Mi Carnet / Cuota
              </NavLink>
            )}

            {flags.hasBookings && (
              <NavLink
                to={`/c/${tenant.slug}/turnos`}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "text-white/85 hover:bg-white/10 hover:text-white"
                  }`
                }
              >
                <Calendar className="h-4 w-4" /> Reservar Turno
              </NavLink>
            )}

            <Link
              to="/login"
              className="ml-2 inline-flex items-center gap-1.5 bg-secondary text-white px-4 py-2 rounded-xl font-extrabold text-xs hover:opacity-90 transition shadow-md"
            >
              <Lock className="h-3.5 w-3.5" /> Administración
            </Link>
          </nav>

          {/* Botón Menú Móvil */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white"
            aria-label="Abrir navegación"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>

        {/* Menú Móvil Desplegable */}
        {mobileMenuOpen && (
          <div className="md:hidden px-4 pb-4 pt-2 border-t border-white/15 space-y-1.5 bg-primary">
            <Link
              to={`/c/${tenant.slug}`}
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-bold hover:bg-white/10"
            >
              <Home className="h-4 w-4" /> Inicio del Club
            </Link>
            {flags.hasMemberships && (
              <Link
                to={`/c/${tenant.slug}/mi-carnet`}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-bold hover:bg-white/10"
              >
                <QrCode className="h-4 w-4" /> Mi Carnet / Pagar Cuota
              </Link>
            )}
            {flags.hasBookings && (
              <Link
                to={`/c/${tenant.slug}/turnos`}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-bold hover:bg-white/10"
              >
                <Calendar className="h-4 w-4" /> Reservar Cancha
              </Link>
            )}
            <Link
              to="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center gap-2 bg-secondary text-white px-3 py-2.5 rounded-xl text-sm font-extrabold mt-2"
            >
              <Lock className="h-4 w-4" /> Acceso Administración
            </Link>
          </div>
        )}
      </header>

      {/* CONTENIDO PRINCIPAL */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <Outlet />
      </main>

      {/* FOOTER INSTITUCIONAL */}
      <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5">
              {theme?.logoUrl && (
                <img
                  src={theme.logoUrl}
                  alt={tenant.name}
                  className="h-9 w-9 rounded-xl bg-white p-1 object-contain"
                />
              )}
              <span className="font-extrabold text-white text-base">
                {tenant.name}
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Portal oficial para socios, deportistas y la comunidad de{" "}
              {tenant.city || "nuestra ciudad"}.
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-white">
              Accesos Directos
            </h4>
            <ul className="space-y-1.5 text-xs text-slate-400">
              <li>
                <Link to={`/c/${tenant.slug}`} className="hover:text-white">
                  Inicio Institucional
                </Link>
              </li>
              {flags.hasMemberships && (
                <li>
                  <Link
                    to={`/c/${tenant.slug}/mi-carnet`}
                    className="hover:text-white"
                  >
                    Consulta de Cuota y Carnet QR
                  </Link>
                </li>
              )}
              {flags.hasBookings && (
                <li>
                  <Link
                    to={`/c/${tenant.slug}/turnos`}
                    className="hover:text-white"
                  >
                    Disponibilidad de Canchas
                  </Link>
                </li>
              )}
            </ul>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-white">
              Sede y Contacto
            </h4>
            {institutional?.address && (
              <p className="text-xs text-slate-400 flex items-start gap-1.5">
                <MapPin className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  {institutional.address}
                  {tenant.city ? `, ${tenant.city}` : ""}
                </span>
              </p>
            )}
            {contact?.whatsappSecretary && (
              <a
                href={`https://wa.me/${contact.whatsappSecretary.replace(/\D/g, "")}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:underline pt-1"
              >
                <MessageCircle className="h-4 w-4" /> Contactar a Secretaría
              </a>
            )}
          </div>
        </div>

        <div className="border-t border-slate-800 py-4 px-4 text-center text-[11px] text-slate-500">
          {tenant.name} • Plataforma gestionada con{" "}
          <strong className="text-slate-300">SportCore</strong> (MB Software)
        </div>
      </footer>
    </div>
  );
}

export default function PublicClubLayout() {
  return (
    <TenantProvider>
      <ClubShell />
    </TenantProvider>
  );
}
