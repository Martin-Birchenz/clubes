import { useState } from "react";
import { Outlet, Link, NavLink } from "react-router-dom";
import { Menu, X, MapPin, MessageCircle, Lock } from "lucide-react";
import { TenantProvider, useTenant } from "../context/TenantContext";
import { initials } from "../lib/clubTheme";

function Escudo({ tenant, theme, size = "md" }) {
  const box = size === "lg" ? "h-[72px] w-[62px]" : "h-[58px] w-[50px]";
  if (theme?.logoUrl) {
    return <img src={theme.logoUrl} alt={`Escudo de ${tenant.name}`} className={`${box} object-contain shrink-0`} />;
  }
  return (
    <div
      aria-hidden="true"
      className={`${box} shrink-0 bg-club text-club-ink flex items-center justify-center`}
      style={{ clipPath: "polygon(0 0, 100% 0, 100% 62%, 50% 100%, 0 62%)" }}
    >
      <span className="font-slab text-lg -mt-2.5">{initials(tenant.name)}</span>
    </div>
  );
}

function ClubShell() {
  const { tenant, theme, flags, contact, institutional, loading, error } = useTenant();
  const [open, setOpen] = useState(false);

  if (loading) {
    return (
      <div className="club-panel min-h-screen flex flex-col items-center justify-center gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-ink border-t-transparent" />
        <p className="eyebrow">Cargando el club…</p>
      </div>
    );
  }

  if (error || !tenant) {
    return (
      <div className="club-panel min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-3xl mb-2">Club no disponible</h1>
        <p className="max-w-md text-ink-soft">{error || "El club no existe o está en mantenimiento."}</p>
      </div>
    );
  }

  const base = `/c/${tenant.slug}`;
  const links = [
    { to: base, label: "Inicio", end: true },
    flags.hasMemberships && { to: `${base}/mi-carnet`, label: "Mi carnet y cuota" },
    flags.hasBookings && { to: `${base}/turnos`, label: "Reservar turno" },
  ].filter(Boolean);
  const wa = contact?.whatsappSecretary
    ? `https://wa.me/${contact.whatsappSecretary.replace(/\D/g, "")}`
    : null;
  const subtitle = [
    institutional?.foundedYear && `Desde ${institutional.foundedYear}`,
    tenant.city,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="club-panel min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 bg-ink text-paper">
        <div aria-hidden="true" className="flag-stripes h-2.5" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <Link to={base} className="flex items-center gap-3 min-w-0">
            <Escudo tenant={tenant} theme={theme} />
            <span className="min-w-0">
              <span className="font-slab text-xl sm:text-2xl leading-tight block truncate">{tenant.name}</span>
              {subtitle && (
                <span className="text-[11px] tracking-[0.14em] uppercase text-paper-line block truncate">{subtitle}</span>
              )}
            </span>
          </Link>

          <nav aria-label="Secciones del club" className="hidden md:flex items-center gap-1">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  `px-3.5 py-2.5 text-[15px] font-semibold underline-offset-[7px] decoration-2 ${
                    isActive ? "underline decoration-club" : "hover:underline decoration-paper-line"
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="md:hidden p-2.5 bg-white/10 text-paper"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {open && (
          <nav aria-label="Secciones del club" className="md:hidden border-t border-dashed border-ink-soft px-4 py-2">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `block px-3 py-3 font-semibold border-l-[6px] ${isActive ? "border-club bg-white/5" : "border-transparent"}`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      <main className="flex-1 w-full">
        <Outlet />
      </main>

      <footer className="bg-ink text-paper mt-16">
        <div aria-hidden="true" className="flag-stripes h-2.5" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-3 gap-8 text-sm">
          <div className="flex items-start gap-3">
            <Escudo tenant={tenant} theme={theme} />
            <div>
              <p className="font-slab text-xl">{tenant.name}</p>
              {subtitle && <p className="mt-1 text-paper-line">{subtitle}</p>}
            </div>
          </div>
          <div>
            <p className="text-[11px] tracking-[0.14em] uppercase text-paper-line font-bold mb-2">En la web</p>
            <ul className="space-y-1.5">
              {links.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="hover:underline">{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-2">
            <p className="text-[11px] tracking-[0.14em] uppercase text-paper-line font-bold">Sede y contacto</p>
            {institutional?.address && (
              <p className="flex items-start gap-2">
                <MapPin className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
                {institutional.address}
                {tenant.city ? `, ${tenant.city}` : ""}
              </p>
            )}
            {wa && (
              <a href={wa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 font-semibold hover:underline">
                <MessageCircle className="h-4 w-4" aria-hidden="true" /> Escribir a secretaría
              </a>
            )}
            <div className="flex gap-3">
              {contact?.instagramUrl && <a href={contact.instagramUrl} target="_blank" rel="noreferrer" className="underline">Instagram</a>}
              {contact?.facebookUrl && <a href={contact.facebookUrl} target="_blank" rel="noreferrer" className="underline">Facebook</a>}
            </div>
          </div>
        </div>
        <div className="border-t border-dashed border-ink-soft">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-paper-line">
            <span>Web del club con SportCore · MB Software</span>
            <Link to="/login" className="inline-flex items-center gap-1.5 hover:underline">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Ingreso de la comisión
            </Link>
          </div>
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
