import { useEffect, useState } from "react";
import { X, Loader2, RefreshCw } from "lucide-react";
import api from "../config/api";
import { useOutletContext } from "react-router-dom";
import { whatsappUrl } from "../lib/paymentLink";
import { notify } from "../lib/notify";
import { apiError, formatDate, formatMoney } from "../lib/format";

const EMPTY = {
  firstName: "",
  lastName: "",
  dni: "",
  memberNumber: "",
  categoryId: "",
  email: "",
  phone: "",
  paidUntil: "",
  status: "active",
};

/**
 * Alta / edición de un socio. Con `member` edita y muestra historial de pagos.
 */
export default function MemberFormModal({ member, categories, onClose, onSaved }) {
  const isEdit = Boolean(member);
  const [form, setForm] = useState(() =>
    isEdit
      ? {
          firstName: member.first_name || "",
          lastName: member.last_name || "",
          dni: member.dni || "",
          memberNumber: member.member_number || "",
          categoryId: String(member.category_id || ""),
          email: member.email || "",
          phone: member.phone || "",
          paidUntil: member.paid_until || "",
          status: member.stored_status || member.status || "active",
        }
      : { ...EMPTY, categoryId: String(categories[0]?.id || "") },
  );
  const [saving, setSaving] = useState(false);
  const [detail, setDetail] = useState(null);
  const [cardCode, setCardCode] = useState(null);
  const { club } = useOutletContext() || {};

  const generateCardCode = async () => {
    if (!window.confirm("Se genera un código nuevo para ver el carnet en la web. El anterior deja de funcionar. ¿Continuar?")) return;
    try {
      const { data } = await api.post(`/admin/members/${member.id}/card-code`);
      setCardCode(data.data.code);
    } catch (err) {
      notify.error(apiError(err, "No se pudo generar el código"));
    }
  };
  const cardMessage = (code) =>
    `Hola ${member.first_name}! Tu código para ver el carnet de ${club?.name || "el club"} en la web es ${code}. Entrá a ${window.location.origin}/c/${club?.slug || ""}/mi-carnet con tu DNI y este código. No lo compartas.`;

  useEffect(() => {
    if (!isEdit) return undefined;
    let alive = true;
    api
      .get(`/admin/members/${member.id}`)
      .then(({ data }) => alive && setDetail(data.data))
      .catch(() => {});
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      alive = false;
      window.removeEventListener("keydown", onKey);
    };
  }, [isEdit, member, onClose]);

  const set = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      ...form,
      categoryId: Number(form.categoryId),
      memberNumber: form.memberNumber || null,
      paidUntil: form.paidUntil || null,
    };
    try {
      const { data } = isEdit
        ? await api.patch(`/admin/members/${member.id}`, payload)
        : await api.post("/admin/members", payload);
      notify.success(data.message || "Socio guardado");
      onSaved(data.data);
    } catch (err) {
      notify.error(apiError(err, "No se pudo guardar el socio"));
    } finally {
      setSaving(false);
    }
  };

  const regenerateQr = async () => {
    if (!window.confirm("Se generará un carnet QR nuevo y el actual dejará de funcionar. ¿Continuar?")) return;
    try {
      const { data } = await api.post(`/admin/members/${member.id}/regenerate-qr`);
      notify.success(data.message);
    } catch (err) {
      notify.error(apiError(err, "No se pudo regenerar el QR"));
    }
  };

  const field = "w-full border border-paper-dash rounded-lg px-3 py-2";

  return (
    <div
      className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="member-form-title"
    >
      <div className="bg-paper-card rounded-md max-w-2xl w-full p-6 shadow-xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 id="member-form-title" className="text-lg font-bold">
            {isEdit ? `Ficha de ${member.last_name}, ${member.first_name}` : "Nuevo socio"}
          </h3>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <label className="block">
            <span className="block font-medium mb-1">Nombre *</span>
            <input required minLength={2} value={form.firstName} onChange={set("firstName")} className={field} autoFocus />
          </label>
          <label className="block">
            <span className="block font-medium mb-1">Apellido *</span>
            <input required minLength={2} value={form.lastName} onChange={set("lastName")} className={field} />
          </label>
          <label className="block">
            <span className="block font-medium mb-1">DNI *</span>
            <input required inputMode="numeric" value={form.dni} onChange={set("dni")} className={field} />
          </label>
          <label className="block">
            <span className="block font-medium mb-1">N° de socio</span>
            <input placeholder="Automático si lo dejás vacío" value={form.memberNumber} onChange={set("memberNumber")} className={field} />
          </label>
          <label className="block">
            <span className="block font-medium mb-1">Categoría *</span>
            <select required value={form.categoryId} onChange={set("categoryId")} className={field}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.is_exempt ? "exenta" : `${formatMoney(c.monthly_fee)}/mes`}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="block font-medium mb-1">Cuota paga hasta</span>
            <input type="date" value={form.paidUntil} onChange={set("paidUntil")} className={field} />
          </label>
          <label className="block">
            <span className="block font-medium mb-1">Celular / WhatsApp</span>
            <input type="tel" value={form.phone} onChange={set("phone")} className={field} />
          </label>
          <label className="block">
            <span className="block font-medium mb-1">Email</span>
            <input type="email" value={form.email} onChange={set("email")} className={field} />
          </label>
          {isEdit && (
            <label className="block">
              <span className="block font-medium mb-1">Situación administrativa</span>
              <select value={form.status} onChange={set("status")} className={field}>
                <option value="active">Activo (la deuda se calcula por vencimiento)</option>
                <option value="suspended">Suspendido</option>
                <option value="inactive">Dado de baja</option>
              </select>
            </label>
          )}

          <div className="sm:col-span-2 flex flex-wrap justify-between gap-2 pt-3 border-t">
            {isEdit ? (
              <span className="flex flex-wrap gap-2">
              <button type="button" onClick={generateCardCode} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer hover:bg-paper">
                Código para ver el carnet
              </button>
              <button type="button" onClick={regenerateQr} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer hover:bg-paper">
                <RefreshCw className="h-3.5 w-3.5" /> Regenerar carnet QR
              </button>
              </span>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border cursor-pointer">
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-ink text-paper font-semibold hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {isEdit ? "Guardar cambios" : "Dar de alta"}
              </button>
            </div>
          </div>
        </form>

        {cardCode && (
          <div className="mt-4 ticket p-4 text-sm space-y-2" role="status">
            <p>
              Código para la web: <strong className="font-mono text-2xl tracking-[0.25em] ml-1">{cardCode}</strong>
            </p>
            <p className="text-ink-soft">Se muestra una sola vez. Pasáselo al socio: con su DNI y este código ve su QR.</p>
            {whatsappUrl(member.phone, cardMessage(cardCode)) ? (
              <a href={whatsappUrl(member.phone, cardMessage(cardCode))} target="_blank" rel="noreferrer" className="inline-block font-semibold underline underline-offset-4">
                Mandárselo por WhatsApp
              </a>
            ) : (
              <p className="text-ink-soft">El socio no tiene celular cargado.</p>
            )}
          </div>
        )}

        {isEdit && (
          <div className="mt-6 text-sm">
            <h4 className="font-bold mb-2">Historial de pagos</h4>
            {!detail ? (
              <p className="text-slate-500">Cargando...</p>
            ) : detail.payments.length === 0 ? (
              <p className="text-slate-500">Todavía no hay cobros registrados.</p>
            ) : (
              <ul className="divide-y border rounded-lg">
                {detail.payments.map((p) => (
                  <li key={p.id} className="px-3 py-2 flex flex-wrap justify-between gap-2">
                    <span>
                      <strong>{formatMoney(p.amount)}</strong> · {p.months_covered}{" "}
                      {p.months_covered === 1 ? "mes" : "meses"} · {p.payment_method}
                    </span>
                    <span className="text-slate-500 text-xs">
                      {new Date(p.created_at).toLocaleDateString("es-AR")} · vence{" "}
                      {formatDate(p.new_paid_until)}
                      {p.recorded_by ? ` · ${p.recorded_by}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
