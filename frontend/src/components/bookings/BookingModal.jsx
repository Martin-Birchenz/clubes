import { useEffect, useState } from "react";
import { X, Loader2 } from "lucide-react";
import api from "../../config/api";
import { notify } from "../../lib/notify";
import { apiError, formatMoney } from "../../lib/format";
import { toMin, toHHMM, displayTime, longDate, WEEKDAYS, weekdayOf, durationLabel } from "../../lib/time";

/**
 * Alta de turno. `preset` = { facilityId, date, start, end } cuando se toca un
 * turno libre de la agenda. `scheduleEnabled` habilita turnos fijos y cupos.
 */
export default function BookingModal({ facilities, preset, scheduleEnabled, onClose, onSaved }) {
  const initialFacility = facilities.find((f) => f.id === preset?.facilityId) || facilities[0];
  const slotMinutes = initialFacility?.slotMinutes || 60;
  const [form, setForm] = useState({
    facilityId: initialFacility?.id || "",
    date: preset?.date,
    start: preset?.start || "18:00",
    end: preset?.end || toHHMM(toMin(preset?.start || "18:00") + slotMinutes),
    clientName: "",
    clientPhone: "",
    partySize: 1,
    repeat: false,
    weeks: 8,
    paymentStatus: "pending",
    customPrice: "",
    notes: "",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const facility = facilities.find((f) => f.id === Number(form.facilityId));
  const hasCapacity = scheduleEnabled && (facility?.capacity || 1) > 1;
  const set = (k) => (e) =>
    setForm((p) => ({ ...p, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const changeFacility = (e) => {
    const f = facilities.find((x) => x.id === Number(e.target.value));
    setForm((p) => ({
      ...p,
      facilityId: Number(e.target.value),
      end: toHHMM(toMin(p.start) + (f?.slotMinutes || 60)),
    }));
  };
  const changeStart = (e) => {
    const start = e.target.value;
    setForm((p) => ({ ...p, start, end: toHHMM(toMin(start) + (facility?.slotMinutes || 60)) }));
  };

  const estimated =
    form.customPrice !== ""
      ? Number(form.customPrice)
      : (facility?.price || 0) * (hasCapacity ? Number(form.partySize) || 1 : 1);

  const submit = async (e) => {
    e.preventDefault();
    if (toMin(form.end) <= toMin(form.start)) {
      notify.error("La hora de fin debe ser posterior a la de inicio");
      return;
    }
    setSaving(true);
    try {
      const common = {
        facilityId: Number(form.facilityId),
        clientName: form.clientName,
        clientPhone: form.clientPhone,
        startTime: form.start,
        endTime: form.end,
        notes: form.notes || null,
        ...(form.customPrice !== "" ? { customPrice: Number(form.customPrice) } : {}),
      };
      const { data } = form.repeat
        ? await api.post("/admin/reservation-series", {
            ...common,
            startDate: form.date,
            weeks: Number(form.weeks),
          })
        : await api.post("/admin/reservations", {
            ...common,
            reservationDate: form.date,
            reservationType: "casual",
            paymentStatus: form.paymentStatus,
            partySize: hasCapacity ? Number(form.partySize) : 1,
          });
      notify.success(data.message || "Turno reservado");
      onSaved();
    } catch (err) {
      notify.error(apiError(err, "No se pudo reservar el turno"));
    } finally {
      setSaving(false);
    }
  };

  const field = "w-full border border-paper-dash bg-paper-card px-3 py-2.5";

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50" role="dialog" aria-modal="true" aria-labelledby="booking-title">
      <form onSubmit={submit} className="bg-paper-card w-full max-w-xl max-h-[92vh] overflow-y-auto p-6 shadow-xl text-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="booking-title" className="text-2xl">Nuevo turno</h2>
            <p className="text-ink-soft mt-1 first-letter:uppercase">{longDate(form.date)}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="p-2 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block sm:col-span-2">
            <span className="block font-semibold mb-1">Cancha o espacio</span>
            <select value={form.facilityId} onChange={changeFacility} className={field} required>
              {facilities.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.disciplineName} · {f.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="block font-semibold mb-1">Fecha</span>
            <input type="date" required value={form.date} onChange={set("date")} className={field} />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="block font-semibold mb-1">Desde</span>
              <input type="time" required value={displayTime(form.start)} onChange={changeStart} className={field} />
            </label>
            <label className="block">
              <span className="block font-semibold mb-1">Hasta</span>
              <input
                type="time"
                required
                value={displayTime(form.end)}
                onChange={(e) => {
                  // Si la hora de fin es menor a la de inicio, es después de medianoche
                  let end = toMin(e.target.value);
                  if (end <= toMin(form.start)) end += 1440;
                  setForm((p) => ({ ...p, end: toHHMM(end) }));
                }}
                className={field}
              />
            </label>
          </div>
          <p className="sm:col-span-2 -mt-2 text-[13px] text-ink-soft">
            Duración: {durationLabel(Math.max(0, toMin(form.end) - toMin(form.start)))}
            {toMin(form.end) > 1440 && " · termina después de medianoche"}
          </p>
          <label className="block">
            <span className="block font-semibold mb-1">Nombre de quien reserva</span>
            <input required minLength={2} value={form.clientName} onChange={set("clientName")} className={field} autoFocus />
          </label>
          <label className="block">
            <span className="block font-semibold mb-1">Celular</span>
            <input type="tel" required minLength={6} value={form.clientPhone} onChange={set("clientPhone")} className={field} />
          </label>
          {hasCapacity && !form.repeat && (
            <label className="block">
              <span className="block font-semibold mb-1">Personas</span>
              <input type="number" min="1" max={facility.capacity} value={form.partySize} onChange={set("partySize")} className={field} />
            </label>
          )}
          <label className="block">
            <span className="block font-semibold mb-1">Precio</span>
            <input
              type="number"
              min="0"
              placeholder={`Tarifa: ${formatMoney(facility?.price)}`}
              value={form.customPrice}
              onChange={set("customPrice")}
              className={field}
            />
          </label>
          {!form.repeat && (
            <label className="block">
              <span className="block font-semibold mb-1">Pago</span>
              <select value={form.paymentStatus} onChange={set("paymentStatus")} className={field}>
                <option value="pending">Pendiente</option>
                <option value="partial">Seña paga</option>
                <option value="paid">Pagado</option>
              </select>
            </label>
          )}

          {scheduleEnabled && (
            <div className="sm:col-span-2 ticket p-3.5">
              <label className="flex items-center gap-2.5 font-semibold cursor-pointer">
                <input type="checkbox" checked={form.repeat} onChange={set("repeat")} className="h-5 w-5" />
                Turno fijo: repetir todos los {WEEKDAYS[weekdayOf(form.date)].toLowerCase()}
              </label>
              {form.repeat && (
                <label className="mt-3 flex items-center gap-2">
                  <span>Durante</span>
                  <input type="number" min="2" max="52" value={form.weeks} onChange={set("weeks")} className="w-20 border border-paper-dash bg-paper-card px-2 py-1.5" />
                  <span>semanas. Las fechas que ya estén ocupadas se saltean.</span>
                </label>
              )}
            </div>
          )}

          <label className="block sm:col-span-2">
            <span className="block font-semibold mb-1">Notas</span>
            <input maxLength={255} value={form.notes} onChange={set("notes")} className={field} placeholder="Opcional" />
          </label>
        </div>

        <div className="mt-6 pt-4 border-t border-paper-line flex flex-wrap items-center justify-between gap-3">
          <p className="text-ink-soft">
            {form.repeat ? "Por turno: " : "Total: "}
            <strong className="text-ink">{formatMoney(estimated)}</strong>
            {facility?.depositAmount > 0 && ` · seña ${formatMoney(facility.depositAmount)}`}
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="min-h-11 px-4 border border-ink cursor-pointer">
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="min-h-11 px-5 bg-ink text-paper font-bold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {form.repeat ? "Crear turno fijo" : "Reservar"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
