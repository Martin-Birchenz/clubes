import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Plus, ExternalLink, LogOut, Wrench, Trash2, Loader2, X } from "lucide-react";
import api from "../../config/api";
import { useAuth } from "../../context/AuthContext";
import { SportPattern } from "../../components/ClubHeader";
import { notify } from "../../lib/notify";
import { apiError, formatMoney } from "../../lib/format";

const INITIAL_FORM = {
  name: "",
  shortName: "",
  slug: "",
  city: "",
  province: "Entre Ríos",
  contactEmail: "",
  contactPhone: "",
  planTier: "pro",
  monthlyFeeArs: 45000,
  primaryColor: "#A3122A",
  secondaryColor: "#FFFFFF",
  flags: {
    hasMemberships: true,
    hasCanteen: true,
    hasBookings: true,
    hasStore: false,
    hasColonia: false,
    hasQrAccess: true,
    hasSubcommissions: true,
  },
  adminUser: { fullName: "", email: "", password: "" },
};

const MODULES = [
  ["hasMemberships", "Socios y cuotas"],
  ["hasBookings", "Turnos"],
  ["hasCanteen", "Cantina"],
  ["hasQrAccess", "Portería con QR"],
  ["hasSubcommissions", "Subcomisiones"],
];

const STATUS = {
  active: { label: "Activo", className: "bg-emerald-100 text-emerald-900" },
  trial: { label: "Prueba", className: "bg-sky-100 text-sky-900" },
  past_due: { label: "Pago atrasado", className: "bg-amber-100 text-amber-900" },
  suspended: { label: "Suspendido", className: "bg-red-100 text-red-900" },
};

const slugify = (v) =>
  v
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const field = "w-full border border-paper-dash bg-paper-card px-3 py-2.5";

function DeleteModal({ tenant, onClose, onDeleted }) {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.delete(`/superadmin/tenants/${tenant.id}`, { data: { confirmSlug: typed.trim() } });
      notify.success(data.message);
      onDeleted();
    } catch (err) {
      notify.error(apiError(err, "No se pudo eliminar el club"));
      setBusy(false);
    }
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="del-title">
      <form onSubmit={submit} className="bg-paper-card w-full max-w-md p-6 space-y-4 text-sm">
        <h2 id="del-title" className="text-2xl">Eliminar {tenant.name}</h2>
        <p className="border-2 border-red-300 bg-red-50 text-red-900 p-3">
          Se borran <strong>para siempre</strong> todos sus datos: socios, cobros, turnos, cantina, usuarios y configuración.
          No se puede deshacer.
        </p>
        <label className="block">
          <span className="block font-semibold mb-1">
            Para confirmar, escribí <code className="bg-paper px-1.5 py-0.5">{tenant.slug}</code>
          </span>
          <input value={typed} onChange={(e) => setTyped(e.target.value)} className={field} autoFocus autoComplete="off" />
        </label>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="min-h-11 px-4 border border-ink font-semibold cursor-pointer">
            Cancelar
          </button>
          <button
            type="submit"
            disabled={busy || typed.trim() !== tenant.slug}
            className="min-h-11 px-4 bg-red-700 text-white font-bold disabled:opacity-40 inline-flex items-center gap-2 cursor-pointer"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Eliminar para siempre
          </button>
        </div>
      </form>
    </div>
  );
}

export default function SuperAdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [toDelete, setToDelete] = useState(null);

  const fetchTenants = async () => {
    try {
      const { data } = await api.get("/superadmin/tenants");
      setTenants(data.data || []);
    } catch (err) {
      notify.error(apiError(err, "Error al cargar clubes"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    sessionStorage.removeItem("cd_impersonate_tenant_id");
    sessionStorage.removeItem("cd_impersonate_tenant_name");
    sessionStorage.removeItem("cd_impersonate_tenant_slug");
    fetchTenants();
  }, []);

  const set = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));
  const setAdmin = (k) => (e) => setForm((p) => ({ ...p, adminUser: { ...p.adminUser, [k]: e.target.value } }));

  const createTenant = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/superadmin/tenants", { ...form, monthlyFeeArs: Number(form.monthlyFeeArs) });
      notify.success(`Club "${form.name}" dado de alta`);
      setShowModal(false);
      setForm(INITIAL_FORM);
      fetchTenants();
    } catch (err) {
      notify.error(apiError(err, "Error al crear el club"));
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (t) => {
    const next = t.subscription_status === "suspended" ? "active" : "suspended";
    if (next === "suspended" && !window.confirm(`¿Suspender ${t.name}? Su web y su panel dejan de funcionar.`)) return;
    try {
      await api.patch(`/superadmin/tenants/${t.id}/status`, { subscriptionStatus: next });
      notify.success(next === "active" ? "Club reactivado" : "Club suspendido");
      fetchTenants();
    } catch (err) {
      notify.error(apiError(err, "No se pudo cambiar el estado"));
    }
  };

  const impersonate = (t) => {
    sessionStorage.setItem("cd_impersonate_tenant_id", String(t.id));
    sessionStorage.setItem("cd_impersonate_tenant_name", t.name);
    sessionStorage.setItem("cd_impersonate_tenant_slug", t.slug);
    navigate("/admin");
  };

  const active = tenants.filter((t) => t.subscription_status === "active");
  const mrr = active.reduce((acc, t) => acc + Number(t.monthly_fee_ars || 0), 0);
  const members = tenants.reduce((acc, t) => acc + Number(t.total_members || 0), 0);

  return (
    <div className="club-panel min-h-screen">
      <header className="relative overflow-hidden text-white" style={{ background: "#1e6b3a", borderBottom: "6px double var(--paper)" }}>
        <SportPattern type="futbol" />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-8 py-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img src="/logo-sport.png" alt="" className="h-10 w-10 object-contain bg-white/90 p-1.5" />
              <div>
                <p className="font-slab text-xl leading-none">SportCore</p>
                <p className="text-[11px] tracking-[0.14em] uppercase opacity-90">Consola MB Software</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="opacity-90 hidden sm:inline">{user?.fullName}</span>
              <Link to="/promo" className="min-h-10 px-3 inline-flex items-center border border-white/70 font-semibold hover:bg-white/10">
                Web comercial
              </Link>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate("/login");
                }}
                className="min-h-10 px-3 inline-flex items-center gap-1.5 border border-white/70 font-semibold hover:bg-white/10 cursor-pointer"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" /> Salir
              </button>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
            <h1 className="text-4xl sm:text-5xl leading-none">Clubes</h1>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="min-h-12 px-5 inline-flex items-center gap-2 bg-white text-ink font-bold cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" /> Nuevo club
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 space-y-6">
        <section aria-label="Resumen" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="ticket p-5">
            <p className="eyebrow">Clubes activos</p>
            <p className="font-slab text-4xl mt-2">{active.length}</p>
            <p className="text-sm text-ink-soft mt-1">de {tenants.length} dados de alta</p>
          </div>
          <div className="ticket p-5">
            <p className="eyebrow">Abono mensual (activos)</p>
            <p className="font-slab text-4xl mt-2">{formatMoney(mrr)}</p>
          </div>
          <div className="ticket p-5">
            <p className="eyebrow">Socios en la plataforma</p>
            <p className="font-slab text-4xl mt-2">{members}</p>
          </div>
        </section>

        <section className="paper-card p-5">
          {loading ? (
            <p className="text-ink-soft">Cargando clubes…</p>
          ) : tenants.length === 0 ? (
            <p className="text-ink-soft">Todavía no hay clubes. Dá de alta el primero con "Nuevo club".</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-[15px]">
                <thead>
                  <tr className="text-left eyebrow">
                    <th className="py-2 border-b-2 border-ink">Club</th>
                    <th className="py-2 border-b-2 border-ink">Plan y abono</th>
                    <th className="py-2 pr-3 border-b-2 border-ink w-24">Socios</th>
                    <th className="py-2 border-b-2 border-ink w-36">Estado</th>
                    <th className="py-2 border-b-2 border-ink text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {tenants.map((t) => {
                    const st = STATUS[t.subscription_status] || STATUS.suspended;
                    return (
                      <tr key={t.id} className="border-b border-dotted border-paper-dash last:border-0 align-top">
                        <td className="py-3 pr-3">
                          <p className="font-semibold">{t.name}</p>
                          <p className="text-[13px] text-ink-soft">
                            /c/{t.slug} · {[t.city, t.province].filter(Boolean).join(", ")}
                          </p>
                        </td>
                        <td className="py-3 pr-3">
                          <span className="uppercase text-xs font-bold px-2 py-0.5 bg-ink text-paper mr-2">{t.plan_tier}</span>
                          {formatMoney(t.monthly_fee_ars)}
                        </td>
                        <td className="py-3 pr-3">{t.total_members}</td>
                        <td className="py-3 pr-3">
                          <span className={`px-2.5 py-1 rounded-full text-[13px] font-semibold ${st.className}`}>{st.label}</span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex flex-wrap justify-end gap-1.5">
                            <a href={`/c/${t.slug}`} target="_blank" rel="noreferrer" className="min-h-10 px-2.5 inline-flex items-center gap-1 border border-ink text-[13px] font-semibold hover:bg-paper">
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> Web
                            </a>
                            <button type="button" onClick={() => impersonate(t)} className="min-h-10 px-2.5 inline-flex items-center gap-1 border border-ink text-[13px] font-semibold hover:bg-paper cursor-pointer">
                              <Wrench className="h-3.5 w-3.5" aria-hidden="true" /> Soporte
                            </button>
                            <button type="button" onClick={() => toggleStatus(t)} className="min-h-10 px-2.5 border border-ink text-[13px] font-semibold hover:bg-paper cursor-pointer">
                              {t.subscription_status === "suspended" ? "Reactivar" : "Suspender"}
                            </button>
                            {t.subscription_status !== "active" && (
                              <button
                                type="button"
                                onClick={() => setToDelete(t)}
                                aria-label={`Eliminar ${t.name}`}
                                className="min-h-10 px-2.5 inline-flex items-center gap-1 border border-red-700 text-red-800 text-[13px] font-semibold hover:bg-red-50 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Eliminar
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-4 text-[13px] text-ink-soft">
            Para eliminar un club primero hay que suspenderlo. La eliminación borra todos sus datos y no se puede deshacer.
          </p>
        </section>
      </main>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="new-title">
          <form onSubmit={createTenant} className="bg-paper-card w-full max-w-2xl max-h-[92vh] overflow-y-auto p-6 text-sm space-y-5">
            <div className="flex items-start justify-between">
              <h2 id="new-title" className="text-2xl">Nuevo club</h2>
              <button type="button" onClick={() => setShowModal(false)} aria-label="Cerrar" className="p-2 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="block font-semibold mb-1">Nombre completo *</span>
                <input required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value, slug: slugify(e.target.value) }))} placeholder="Ej: Club Atlético Victoria" className={field} />
              </label>
              <label className="block">
                <span className="block font-semibold mb-1">Nombre corto *</span>
                <input required value={form.shortName} onChange={set("shortName")} placeholder="Ej: Atlético Victoria" className={field} />
              </label>
              <label className="block">
                <span className="block font-semibold mb-1">Dirección web *</span>
                <input required pattern="[a-z0-9-]+" value={form.slug} onChange={set("slug")} className={field} />
                <span className="text-xs text-ink-soft">/c/{form.slug || "…"}</span>
              </label>
              <label className="block">
                <span className="block font-semibold mb-1">Ciudad</span>
                <input value={form.city} onChange={set("city")} className={field} />
              </label>
              <label className="block">
                <span className="block font-semibold mb-1">Email de contacto *</span>
                <input type="email" required value={form.contactEmail} onChange={set("contactEmail")} className={field} />
              </label>
              <label className="block">
                <span className="block font-semibold mb-1">Teléfono *</span>
                <input required value={form.contactPhone} onChange={set("contactPhone")} className={field} />
              </label>
              <label className="block">
                <span className="block font-semibold mb-1">Plan</span>
                <select value={form.planTier} onChange={set("planTier")} className={field}>
                  <option value="base">Base</option>
                  <option value="pro">Pro</option>
                  <option value="full">Full</option>
                </select>
              </label>
              <label className="block">
                <span className="block font-semibold mb-1">Abono mensual (ARS)</span>
                <input type="number" min="0" value={form.monthlyFeeArs} onChange={set("monthlyFeeArs")} className={field} />
              </label>
              <label className="block">
                <span className="block font-semibold mb-1">Color principal</span>
                <input type="color" value={form.primaryColor} onChange={set("primaryColor")} className="h-11 w-20 border border-paper-dash cursor-pointer" />
              </label>
              <label className="block">
                <span className="block font-semibold mb-1">Color secundario</span>
                <input type="color" value={form.secondaryColor} onChange={set("secondaryColor")} className="h-11 w-20 border border-paper-dash cursor-pointer" />
              </label>
            </div>

            <fieldset>
              <legend className="font-slab text-lg">Módulos</legend>
              <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {MODULES.map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      className="h-5 w-5"
                      checked={form.flags[key]}
                      onChange={(e) => setForm((p) => ({ ...p, flags: { ...p.flags, [key]: e.target.checked } }))}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="ticket p-4">
              <legend className="font-slab text-lg px-1">Administrador del club</legend>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block">
                  <span className="block font-semibold mb-1">Nombre *</span>
                  <input required value={form.adminUser.fullName} onChange={setAdmin("fullName")} className={field} />
                </label>
                <label className="block">
                  <span className="block font-semibold mb-1">Email *</span>
                  <input type="email" required value={form.adminUser.email} onChange={setAdmin("email")} className={field} />
                </label>
                <label className="block">
                  <span className="block font-semibold mb-1">Contraseña *</span>
                  <input type="password" required minLength={8} autoComplete="new-password" value={form.adminUser.password} onChange={setAdmin("password")} className={field} />
                </label>
              </div>
            </fieldset>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowModal(false)} className="min-h-11 px-4 border border-ink font-semibold cursor-pointer">
                Cancelar
              </button>
              <button type="submit" disabled={saving} className="min-h-11 px-5 bg-ink text-paper font-bold disabled:opacity-60 inline-flex items-center gap-2 cursor-pointer">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />} Dar de alta
              </button>
            </div>
          </form>
        </div>
      )}

      {toDelete && (
        <DeleteModal
          tenant={toDelete}
          onClose={() => setToDelete(null)}
          onDeleted={() => {
            setToDelete(null);
            fetchTenants();
          }}
        />
      )}
    </div>
  );
}
