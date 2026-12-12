import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { X, Loader2 } from "lucide-react";
import api from "../config/api";
import { useAuth } from "../context/AuthContext";
import { notify } from "../lib/notify";
import { apiError } from "../lib/format";

/** Cambio de la propia contraseña. Al terminar cierra la sesión. */
export default function ChangePasswordModal({ onClose }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", repeat: "" });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.repeat) {
      notify.error("Las contraseñas nuevas no coinciden");
      return;
    }
    setBusy(true);
    try {
      const { data } = await api.post("/auth/change-password", {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      notify.success(data.message);
      logout();
      navigate("/login", { replace: true });
    } catch (err) {
      notify.error(apiError(err, "No se pudo cambiar la contraseña"));
      setBusy(false);
    }
  };

  const field = "w-full border border-paper-dash bg-paper-card px-3 py-2.5";
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="cp-title">
      <form onSubmit={submit} className="bg-paper-card text-ink w-full max-w-sm p-6 space-y-4 text-sm">
        <div className="flex items-start justify-between">
          <h2 id="cp-title" className="text-2xl">Cambiar mi contraseña</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="p-1.5 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>
        <label className="block">
          <span className="block font-semibold mb-1">Contraseña actual</span>
          <input type="password" required autoComplete="current-password" value={form.currentPassword} onChange={set("currentPassword")} className={field} autoFocus />
        </label>
        <label className="block">
          <span className="block font-semibold mb-1">Nueva contraseña</span>
          <input type="password" required minLength={8} autoComplete="new-password" value={form.newPassword} onChange={set("newPassword")} className={field} />
          <span className="text-xs text-ink-soft">Mínimo 8 caracteres, con letras y números.</span>
        </label>
        <label className="block">
          <span className="block font-semibold mb-1">Repetir nueva contraseña</span>
          <input type="password" required autoComplete="new-password" value={form.repeat} onChange={set("repeat")} className={field} />
        </label>
        <button type="submit" disabled={busy} className="w-full min-h-11 bg-ink text-paper font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Cambiar contraseña
        </button>
      </form>
    </div>
  );
}
