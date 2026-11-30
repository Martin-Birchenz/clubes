import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  Store,
  QrCode,
  Globe,
  ExternalLink,
  LogOut,
  ShieldAlert,
  ArrowLeft,
  Menu,
  X,
} from "lucide-react";
import api from "../config/api";
import { useAuth } from "../context/AuthContext";

export default function AdminLayout() {
  const { user, logout, hasModule } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const isSuperAdmin = user?.roleCode === "superadmin";
  const impersonatedName = sessionStorage.getItem("cd_impersonate_tenant_name");
  const impersonatedSlug = sessionStorage.getItem("cd_impersonate_tenant_slug");

  const [clubInfo, setClubInfo] = useState({
    name: impersonatedName || user?.tenantName || "Club Deportivo",
    slug: impersonatedSlug || user?.tenantSlug || user?.slug || "",
  });

  useEffect(() => {
    setClubInfo({
      name: impersonatedName || user?.tenantName || "Club Deportivo",
      slug: impersonatedSlug || user?.tenantSlug || user?.slug || "",
    });

    // Si el token del admin del club no traía el slug, lo consultamos de su configuración
    if (!impersonatedSlug && !user?.tenantSlug && !user?.slug) {
      api
        .get("/admin/site")
        .then(({ data }) => {
          const tenantData = data?.data?.tenant || data?.data;
          if (tenantData?.slug) {
            setClubInfo((prev) => ({
              name: tenantData.name || prev.name,
              slug: tenantData.slug,
            }));
          }
        })
        .catch(() => {});
    }
  }, [impersonatedName, impersonatedSlug, user]);

  const navItems = [
    {
      to: "/admin",
      label: "Inicio / Resumen",
      icon: LayoutDashboard,
      module: "members",
      end: true,
    },
    {
      to: "/admin/socios",
      label: "Socios y Cuotas",
      icon: Users,
      module: "members",
    },
    {
      to: "/admin/turnos",
      label: "Turnero Canchas",
      icon: CalendarDays,
      module: "bookings",
    },
    {
      to: "/admin/cantina",
      label: "Cantina / Buffet",
      icon: Store,
      module: "canteen",
    },
    {
      to: "/admin/porteria",
      label: "Portería QR",
      icon: QrCode,
      module: "access_control",
    },
    {
      to: "/admin/sitio",
      label: "Sitio Web / CMS",
      icon: Globe,
      module: "all",
    },
  ];

  const visibleItems = navItems.filter((item) =>
    typeof hasModule === "function" ? hasModule(item.module) : true,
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
    <div className="min-h-screen bg-slate-100/80 flex flex-col">
      {isSuperAdmin && (
        <div className="bg-amber-400 text-slate-950 px-4 py-2 text-xs font-extrabold flex items-center justify-between gap-2 shadow-xs">
          <div className="flex items-center gap-2 truncate">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span className="truncate">
              MODO SOPORTE MB SOFTWARE — {clubInfo.name}
            </span>
          </div>
          <button
            type="button"
            onClick={handleExitSupport}
            className="inline-flex items-center gap-1.5 bg-[#070B14] hover:bg-slate-800 text-white px-3 py-1 rounded-lg text-xs font-bold shrink-0 cursor-pointer transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver a SuperAdmin
          </button>
        </div>
      )}

      <div className="flex-1 flex flex-col md:flex-row">
        <aside className="w-full md:w-64 bg-[#070B14] text-white flex flex-col p-4 shrink-0 border-r border-white/10">
          <div className="flex items-center justify-between md:block pb-4 border-b border-white/10">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-lg bg-emerald-500/15 border border-emerald-400/30 p-1 flex items-center justify-center">
                  <img
                    src="/logo-sport.webp"
                    alt="SportCore"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-400 block leading-none">
                    SportCore
                  </span>
                  <span className="text-[10px] text-slate-400">
                    MB Software
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2.5 space-y-2">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-400">
                    Institución Activa
                  </p>
                  <h1 className="font-extrabold text-sm truncate mt-0.5 text-white">
                    {clubInfo.name}
                  </h1>
                </div>

                {clubInfo.slug && (
                  <a
                    href={`/c/${clubInfo.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full inline-flex items-center justify-center gap-1.5 bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border border-emerald-400/30 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Ver Portal Público
                  </a>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="md:hidden p-2 rounded-lg bg-white/10 text-white"
              aria-label="Abrir menú"
            >
              {menuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>

          <div
            className={`${
              menuOpen ? "flex" : "hidden"
            } md:flex flex-col flex-1 mt-4`}
          >
            <nav className="space-y-1 flex-1">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                        isActive
                          ? "bg-emerald-500 text-slate-950 font-extrabold shadow-md shadow-emerald-500/20"
                          : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>

            <div className="pt-3 mt-4 border-t border-white/10">
              <p className="text-xs text-slate-400 truncate mb-2 px-1">
                {user?.fullName}
              </p>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold text-red-300 hover:bg-red-500/10 transition cursor-pointer"
              >
                <LogOut className="h-4 w-4" /> Cerrar Sesión
              </button>
            </div>
          </div>
        </aside>

        <main className="flex-1 p-4 md:p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
