import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  Store,
  QrCode,
  Globe,
  UserCog,
  GraduationCap,
  BellRing,
  KeyRound,
  ExternalLink,
  LogOut,
  ShieldAlert,
  ArrowLeft,
  Menu,
  X,
} from "lucide-react";
import api from "../config/api";
import { applyClubTheme, initials } from "../lib/clubTheme";
import ChangePasswordModal from "../components/ChangePasswordModal";
import { useAuth } from "../context/AuthContext";

export default function AdminLayout() {
  const { user, logout, hasModule } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const isSuperAdmin = user?.roleCode === "superadmin";
  const impersonatedName = sessionStorage.getItem("cd_impersonate_tenant_name");
  const impersonatedSlug = sessionStorage.getItem("cd_impersonate_tenant_slug");

  // El login devuelve user.tenant = { id, slug, name }; colores, escudo y
  // fondo deportivo salen de la configuración del club (/admin/site).
  const [showPassword, setShowPassword] = useState(false);
  const [club, setClub] = useState({
    name: impersonatedName || user?.tenant?.name || "Club",
    slug: impersonatedSlug || user?.tenant?.slug || "",
    logoUrl: null,
    headerPattern: "liso",
    foundedYear: null,
    city: null,
  });

  useEffect(() => {
    let alive = true;
    api
      .get("/admin/site")
      .then(({ data }) => {
        if (!alive) return;
        const t = data?.data?.tenant || {};
        const c = data?.data?.content || {};
        applyClubTheme({ primary: c.primaryColor, secondary: c.secondaryColor });
        setClub((prev) => ({
          ...prev,
          name: t.name || prev.name,
          shortName: t.shortName,
          slug: t.slug || prev.slug,
          logoUrl: c.logoUrl,
          headerPattern: c.headerPattern || "liso",
          foundedYear: c.foundedYear,
        }));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [impersonatedName, impersonatedSlug, user]);

  const clubInfo = club;

  const navItems = [
    {
      to: "/admin",
      label: "Inicio",
      icon: LayoutDashboard,
      module: null,
      end: true,
    },
    {
      to: "/admin/socios",
      label: "Socios y cuotas",
      icon: Users,
      module: "members",
    },
    {
      to: "/admin/avisos",
      label: "Avisos de cuota",
      icon: BellRing,
      module: "members",
    },
    {
      to: "/admin/turnos",
      label: "Turnos",
      icon: CalendarDays,
      module: "bookings",
    },
    {
      to: "/admin/clases",
      label: "Escuelitas",
      icon: GraduationCap,
      module: ["classes", "bookings", "members"],
    },
    {
      to: "/admin/cantina",
      label: "Cantina",
      icon: Store,
      module: "canteen",
    },
    {
      to: "/admin/porteria",
      label: "Portería",
      icon: QrCode,
      module: ["access_control", "members"],
    },
    {
      to: "/admin/sitio",
      label: "Sitio del club",
      icon: Globe,
      module: "all",
    },
    {
      to: "/admin/usuarios",
      label: "Usuarios",
      icon: UserCog,
      module: "all",
    },
  ];

  const visibleItems = navItems.filter((item) =>
    !item.module || hasModule(item.module),
  );

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleExitSupport = () => {
    sessionStorage.removeItem("cd_impersonate_tenant_id");
    sessionStorage.removeItem("cd_impersonate_tenant_name");
    sessionStorage.removeItem("cd_impersonate_tenant_slug");
    navigate("/superadmin");
  };

  return (
    <div className="club-panel min-h-screen flex flex-col">
      {isSuperAdmin && (
        <div className="bg-amber-400 text-slate-950 px-4 py-2 text-xs font-extrabold flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 truncate">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span className="truncate">MODO SOPORTE MB SOFTWARE — {clubInfo.name}</span>
          </div>
          <button
            type="button"
            onClick={handleExitSupport}
            className="inline-flex items-center gap-1.5 bg-ink hover:opacity-90 text-paper px-3 py-1 rounded text-xs font-bold shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver a SuperAdmin
          </button>
        </div>
      )}

      <div className="flex-1 flex flex-col md:flex-row">
        <aside className="w-full md:w-64 bg-ink text-paper flex flex-col shrink-0">
          <div aria-hidden="true" className="flag-stripes h-3.5" />
          <div className="flex items-center justify-between gap-3 px-5 py-5 border-b border-dashed border-ink-soft">
            <div className="flex items-center gap-3 min-w-0">
              {clubInfo.logoUrl ? (
                <img
                  src={clubInfo.logoUrl}
                  alt={`Escudo de ${clubInfo.name}`}
                  className="h-14 w-12 object-contain shrink-0"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="h-[60px] w-[52px] shrink-0 bg-club text-club-ink flex items-center justify-center"
                  style={{ clipPath: "polygon(0 0, 100% 0, 100% 62%, 50% 100%, 0 62%)" }}
                >
                  <span className="font-slab text-lg -mt-2.5">{initials(clubInfo.name)}</span>
                </div>
              )}
              <div className="min-w-0">
                <p className="font-slab text-xl leading-tight truncate">
                  {clubInfo.name}
                </p>
                <p className="mt-1 text-[11px] tracking-[0.14em] uppercase text-paper-line truncate">
                  {clubInfo.foundedYear ? `Desde ${clubInfo.foundedYear}` : clubInfo.shortName || "Panel del club"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="md:hidden p-2.5 rounded bg-white/10 text-paper"
              aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>

          <div className={`${menuOpen ? "flex" : "hidden"} md:flex flex-col flex-1`}>
            <nav aria-label="Menú del club" className="flex-1 px-3 py-4 space-y-0.5">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3.5 py-3 text-[15px] transition border-l-[6px] ${
                        isActive
                          ? "bg-paper text-ink font-bold border-club"
                          : "text-paper font-medium border-transparent hover:bg-white/[0.06]"
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>

            <div className="px-5 py-4 border-t border-dashed border-ink-soft space-y-2">
              {clubInfo.slug && (
                <a
                  href={`/c/${clubInfo.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 text-sm text-paper hover:underline"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  Ver la web del club
                </a>
              )}
              <p className="text-xs text-paper-line truncate">{user?.fullName}</p>
              {!isSuperAdmin && (
                <button
                  type="button"
                  onClick={() => setShowPassword(true)}
                  className="flex items-center gap-2 py-1 text-sm text-paper hover:underline cursor-pointer"
                >
                  <KeyRound className="h-4 w-4" aria-hidden="true" /> Cambiar mi contraseña
                </button>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-2 py-1.5 text-sm font-semibold text-paper hover:underline cursor-pointer"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" /> Cerrar sesión
              </button>
              <p className="pt-1 text-[10px] uppercase tracking-widest text-ink-soft">SportCore · MB Software</p>
            </div>
          </div>
        </aside>

        <main className="flex-1 min-w-0 p-4 md:p-8 overflow-y-auto">
          <Outlet context={{ club: clubInfo }} />
        </main>
        {showPassword && <ChangePasswordModal onClose={() => setShowPassword(false)} />}
      </div>
    </div>
  );
}
