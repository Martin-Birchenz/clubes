import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { UserPlus, KeyRound, X, Loader2 } from "lucide-react";
import api from "../../config/api";
import ClubHeader from "../../components/ClubHeader";
import { useAuth } from "../../context/AuthContext";
import { notify } from "../../lib/notify";
import { apiError } from "../../lib/format";

const ROLE_HELP = {
  club_admin: "Todo el panel, incluidos usuarios, sitio y Mercado Pago.",
  secretaria: "Socios y cuotas, turnos y portería.",
  tesoreria: "Socios y cuotas, cantina y caja.",
  cantina: "Sólo la cantina.",
  porteria: "Sólo la portería (escanear carnets).",
};

const field = "w-full border border-paper-dash bg-paper-card px-3 py-2.5";

/** Contraseña sugerida fácil de dictar: palabra + 4 números. */
function suggestPassword() {
  const words = ["cancha", "tribuna", "pelota", "arco", "cancha", "camiseta", "gol", "club"];
  const w = words[Math.floor(Math.random() * words.length)];
  return `${w}${String(Math.floor(1000 + Math.random() * 9000))}`;
}

function Modal({ title, onClose, onSubmit, busy, submitLabel, children }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <form onSubmit={onSubmit} className="bg-paper-card w-full max-w-md p-6 space-y-4 text-sm">
        <div className="flex items-start justify-between">
          <h2 className="text-2xl">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="p-1.5 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="min-h-11 px-4 border border-ink font-semibold cursor-pointer">
            Cancelar
          </button>
          <button type="submit" disabled={busy} className="min-h-11 px-5 bg-ink text-paper font-bold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function AdminUsers() {
  const { club } = useOutletContext() || {};
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(null);
  const [resetting, setResetting] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const [u, r] = await Promise.all([api.get("/admin/users"), api.get("/admin/roles")]);
      setUsers(u.data.data || []);
      setRoles(r.data.data || []);
    } catch (err) {
      notify.error(apiError(err, "No se pudieron cargar los usuarios"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () =>
    setCreating({
      fullName: "",
      email: "",
      phone: "",
      roleId: roles.find((r) => r.code === "secretaria")?.id || roles[0]?.id,
      password: suggestPassword(),
    });

  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/admin/users", { ...creating, roleId: Number(creating.roleId) });
      notify.success(`Usuario creado. Pasale su email y la contraseña: ${creating.password}`);
      setCreating(null);
      load();
    } catch (err) {
      notify.error(apiError(err, "No se pudo crear el usuario"));
    } finally {
      setBusy(false);
    }
  };

  const update = async (u, body, okMsg) => {
    try {
      await api.patch(`/admin/users/${u.id}`, body);
      notify.success(okMsg);
      load();
    } catch (err) {
      notify.error(apiError(err, "No se pudo actualizar"));
      load();
    }
  };

  const reset = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post(`/admin/users/${resetting.user.id}/password`, { password: resetting.password });
      notify.success(`Contraseña nueva de ${resetting.user.full_name}: ${resetting.password}`);
      setResetting(null);
    } catch (err) {
      notify.error(apiError(err, "No se pudo cambiar la contraseña"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="-m-4 md:-m-8">
      <ClubHeader pattern={club?.headerPattern} eyebrow={club?.name} title="Usuarios del club">
        <button
          type="button"
          onClick={openCreate}
          disabled={roles.length === 0}
          className="inline-flex items-center gap-2 min-h-12 px-5 border-2 border-white bg-white text-ink font-bold text-[15px] disabled:opacity-60 cursor-pointer"
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" /> Nuevo usuario
        </button>
      </ClubHeader>

      <div className="p-4 md:p-8 lg:px-10 space-y-6">
        <section className="paper-card p-5 md:p-6">
          <p className="text-ink-soft">
            Cada persona de la comisión tiene su propio usuario. El rol define qué partes del panel ve.
          </p>
          {loading ? (
            <p className="mt-4 text-ink-soft">Cargando…</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-[15px]">
                <thead>
                  <tr className="text-left eyebrow">
                    <th className="py-2 border-b-2 border-ink">Persona</th>
                    <th className="py-2 border-b-2 border-ink w-64">Rol</th>
                    <th className="py-2 border-b-2 border-ink w-36">Último ingreso</th>
                    <th className="py-2 border-b-2 border-ink text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const isMe = u.id === me?.id;
                    return (
                      <tr key={u.id} className={`border-b border-dotted border-paper-dash last:border-0 align-top ${u.is_active ? "" : "opacity-60"}`}>
                        <td className="py-3 pr-3">
                          <p className="font-semibold">
                            {u.full_name} {isMe && <span className="text-ink-soft font-normal">(vos)</span>}
                          </p>
                          <p className="text-[13px] text-ink-soft">{u.email}</p>
                          {!u.is_active && <p className="text-[13px] font-semibold">Desactivado</p>}
                        </td>
                        <td className="py-3 pr-3">
                          <select
                            aria-label={`Rol de ${u.full_name}`}
                            value={u.role_id}
                            disabled={isMe}
                            onChange={(e) => update(u, { roleId: Number(e.target.value) }, "Rol actualizado")}
                            className="w-full border border-paper-dash bg-paper-card px-2 py-2 disabled:opacity-70"
                          >
                            {roles.map((r) => (
                              <option key={r.id} value={r.id}>{r.name}</option>
                            ))}
                          </select>
                          <p className="mt-1 text-[12px] text-ink-soft">{ROLE_HELP[u.role_code] || ""}</p>
                        </td>
                        <td className="py-3 pr-3 text-[13px] text-ink-soft">
                          {u.last_login_at ? new Date(u.last_login_at).toLocaleDateString("es-AR") : "Nunca"}
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex flex-wrap justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setResetting({ user: u, password: suggestPassword() })}
                              className="min-h-10 px-2.5 inline-flex items-center gap-1 border border-ink text-[13px] font-semibold hover:bg-paper cursor-pointer"
                            >
                              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" /> Contraseña
                            </button>
                            {!isMe && (
                              <button
                                type="button"
                                onClick={() =>
                                  (u.is_active
                                    ? window.confirm(`¿Desactivar a ${u.full_name}? No va a poder entrar al panel.`)
                                    : true) &&
                                  update(u, { isActive: !u.is_active }, u.is_active ? "Usuario desactivado" : "Usuario reactivado")
                                }
                                className="min-h-10 px-2.5 border border-ink text-[13px] font-semibold hover:bg-paper cursor-pointer"
                              >
                                {u.is_active ? "Desactivar" : "Reactivar"}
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
        </section>

        <section className="ticket p-5 text-sm">
          <p className="font-slab text-lg">Qué ve cada rol</p>
          <ul className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1">
            {roles.map((r) => (
              <li key={r.id}>
                <strong>{r.name}:</strong> {ROLE_HELP[r.code] || (r.permissions?.modules || []).join(", ")}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {creating && (
        <Modal title="Nuevo usuario" onClose={() => setCreating(null)} onSubmit={create} busy={busy} submitLabel="Crear usuario">
          <label className="block">
            <span className="block font-semibold mb-1">Nombre y apellido</span>
            <input required minLength={2} value={creating.fullName} onChange={(e) => setCreating({ ...creating, fullName: e.target.value })} className={field} autoFocus />
          </label>
          <label className="block">
            <span className="block font-semibold mb-1">Email (para ingresar)</span>
            <input type="email" required value={creating.email} onChange={(e) => setCreating({ ...creating, email: e.target.value })} className={field} />
          </label>
          <label className="block">
            <span className="block font-semibold mb-1">Rol</span>
            <select value={creating.roleId} onChange={(e) => setCreating({ ...creating, roleId: e.target.value })} className={field}>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
            <span className="text-xs text-ink-soft">{ROLE_HELP[roles.find((r) => r.id === Number(creating.roleId))?.code] || ""}</span>
          </label>
          <label className="block">
            <span className="block font-semibold mb-1">Contraseña inicial</span>
            <input required minLength={8} value={creating.password} onChange={(e) => setCreating({ ...creating, password: e.target.value })} className={`${field} font-mono`} />
            <span className="text-xs text-ink-soft">Pasásela a la persona; después la puede cambiar desde su menú.</span>
          </label>
        </Modal>
      )}

      {resetting && (
        <Modal title={`Contraseña de ${resetting.user.full_name}`} onClose={() => setResetting(null)} onSubmit={reset} busy={busy} submitLabel="Cambiar contraseña">
          <label className="block">
            <span className="block font-semibold mb-1">Contraseña nueva</span>
            <input required minLength={8} value={resetting.password} onChange={(e) => setResetting({ ...resetting, password: e.target.value })} className={`${field} font-mono`} autoFocus />
          </label>
          <p className="text-ink-soft">Si la persona tenía el panel abierto, se le cierra la sesión.</p>
        </Modal>
      )}
    </div>
  );
}
