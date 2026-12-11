import { useEffect, useState } from "react";
import {
  Calendar,
  Clock,
  MessageCircle,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import api from "../../config/api";
import { useTenant } from "../../context/TenantContext";
import { displayTime, todayAR } from "../../lib/time";

const TIME_SLOTS = [
  "09:00",
  "10:00",
  "11:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
  "18:00",
  "19:00",
  "20:00",
  "21:00",
  "22:00",
];

export default function PublicBookings() {
  const { tenant, contact, flags } = useTenant();
  // Reserva online con seña (Mercado Pago)
  const [booking, setBooking] = useState(null); // { fac, slot }
  const [bookingForm, setBookingForm] = useState({ clientName: "", clientPhone: "", partySize: 1 });
  const [bookingError, setBookingError] = useState(null);
  const [bookingBusy, setBookingBusy] = useState(false);

  const submitBooking = async (e) => {
    e.preventDefault();
    setBookingBusy(true);
    setBookingError(null);
    try {
      const { data: res } = await api.post(`/public/c/${tenant.slug}/bookings/checkout`, {
        facilityId: booking.fac.id,
        date,
        start: booking.slot.start,
        end: booking.slot.end,
        clientName: bookingForm.clientName,
        clientPhone: bookingForm.clientPhone,
        partySize: Number(bookingForm.partySize) || 1,
      });
      window.location.assign(res.data.initPoint);
    } catch (err) {
      setBookingError(err.response?.data?.message || "No se pudo iniciar la reserva");
      setBookingBusy(false);
    }
  };
  const today = todayAR();

  const [date, setDate] = useState(today);
  const [data, setData] = useState({
    disciplines: [],
    facilities: [],
    occupiedSlots: [],
  });
  // Turnos reales por cancha (horarios, duración y seña configurados por el club)
  const [slotData, setSlotData] = useState({ enabled: false, facilities: [] });
  const [selectedDiscId, setSelectedDiscId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [res, slotsRes] = await Promise.all([
          api.get(`/public/c/${tenant.slug}/bookings/availability`, { params: { date } }),
          api
            .get(`/public/c/${tenant.slug}/bookings/slots`, { params: { date } })
            .catch(() => ({ data: { data: { enabled: false, facilities: [] } } })),
        ]);
        const payload = res.data.data;
        setSlotData(slotsRes.data.data);
        setData(payload);
        if (payload.disciplines.length > 0 && !selectedDiscId) {
          setSelectedDiscId(payload.disciplines[0].id);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [tenant.slug, date]);

  const isSlotOccupied = (facilityId, slotHour) => {
    return data.occupiedSlots.some((occ) => {
      if (occ.facility_id !== facilityId) return false;
      const start = occ.start_time.slice(0, 5);
      const end = occ.end_time.slice(0, 5);
      return slotHour >= start && slotHour < end;
    });
  };

  const buildWhatsappBookingLink = (facility, slotHour, slot) => {
    if (!contact?.whatsappSecretary) return null;
    const phone = contact.whatsappSecretary.replace(/\D/g, "");
    const formattedDate = new Date(`${date}T12:00:00`).toLocaleDateString(
      "es-AR",
    );
    const range = slot ? `de *${displayTime(slot.start)} a ${displayTime(slot.end)} hs*` : `a las *${slotHour} hs*`;
    const deposit =
      facility.depositAmount > 0
        ? ` ¿Cómo hago la seña de $${Number(facility.depositAmount).toLocaleString("es-AR")}?`
        : "";
    const msg = `Hola ${tenant.shortName}! Quisiera reservar *${facility.name}* el día *${formattedDate}* ${range}.${deposit}`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  };

  const useRealSlots = slotData.enabled && slotData.facilities.length > 0;
  // Sólo disciplinas con algún espacio publicado
  const disciplines = useRealSlots
    ? data.disciplines.filter((d) => slotData.facilities.some((f) => f.disciplineId === d.id))
    : data.disciplines;
  const activeDiscId = disciplines.some((d) => d.id === selectedDiscId)
    ? selectedDiscId
    : disciplines[0]?.id;
  const facilities = useRealSlots
    ? slotData.facilities.filter((f) => f.disciplineId === activeDiscId)
    : data.facilities.filter((f) => f.discipline_id === activeDiscId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">
            Disponibilidad de Canchas y Espacios
          </h1>
          <p className="text-sm text-gray-600">
            Consultá horarios libres en tiempo real y reservá directo por
            WhatsApp
          </p>
        </div>

        <div className="flex items-center gap-2 bg-surface border border-gray-200 px-3 py-2 rounded-xl">
          <Calendar className="h-4 w-4 text-primary" />
          <input
            type="date"
            min={today}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="text-sm font-semibold focus:outline-none"
          />
        </div>
      </div>

      {/* Pestañas de Disciplinas */}
      {disciplines.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {disciplines.map((d) => (
            <button
              key={d.id}
              onClick={() => setSelectedDiscId(d.id)}
              className={`px-4 py-2 rounded-xl text-sm font-bold transition cursor-pointer ${
                activeDiscId === d.id
                  ? "bg-primary text-white"
                  : "bg-surface border border-gray-200 hover:bg-gray-50"
              }`}
            >
              {d.name}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <p className="text-center py-10 text-sm text-gray-500">
          Consultando disponibilidad...
        </p>
      ) : facilities.length === 0 ? (
        <div className="bg-surface p-8 rounded-2xl border border-gray-200 text-center text-sm text-gray-600">
          No hay canchas habilitadas para reserva online en esta disciplina.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {facilities.map((fac) => (
            <div
              key={fac.id}
              className="bg-surface rounded-2xl border border-gray-200 p-5 shadow-xs space-y-4"
            >
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <div>
                  <h2 className="font-bold text-lg">{fac.name}</h2>
                  <p className="text-xs text-gray-500">
                    Tarifa general:{" "}
                    <strong>
                      ${Number(fac.price ?? fac.default_price).toLocaleString("es-AR")}
                    </strong>
                    {fac.capacity > 1 && " por persona"}
                    {(fac.memberDiscountPercent ?? fac.member_discount_percent) > 0 &&
                      ` • Socios al día: ${fac.memberDiscountPercent ?? fac.member_discount_percent}% OFF`}
                    {fac.depositAmount > 0 &&
                      ` • Seña: $${Number(fac.depositAmount).toLocaleString("es-AR")}`}
                  </p>
                </div>
              </div>

              {useRealSlots && fac.slots.length === 0 && (
                <p className="text-sm text-gray-600">No abre este día.</p>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {(useRealSlots
                  ? fac.slots.map((s) => ({ hour: displayTime(s.start), occupied: !s.available, real: s }))
                  : TIME_SLOTS.map((h) => ({ hour: h, occupied: isSlotOccupied(fac.id, h), real: null }))
                ).map(({ hour: slot, occupied, real }) => {
                  const waUrl = buildWhatsappBookingLink(fac, slot, real);

                  if (occupied) {
                    return (
                      <div
                        key={slot}
                        className="flex items-center justify-between px-3 py-2 rounded-xl bg-red-50 border border-red-100 text-red-700 text-xs font-semibold opacity-75"
                      >
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" /> {slot}
                        </span>
                        <span className="flex items-center gap-0.5">
                          <XCircle className="h-3.5 w-3.5" /> Ocupado
                        </span>
                      </div>
                    );
                  }

                  if (useRealSlots && flags.onlinePayments && fac.depositAmount > 0 && real) {
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => {
                          setBookingError(null);
                          setBooking({ fac, slot: real });
                        }}
                        className="flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 hover:bg-emerald-600 hover:text-white transition text-xs font-bold cursor-pointer"
                      >
                        <span className="flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" /> {slot}
                        </span>
                        <span>Reservar</span>
                      </button>
                    );
                  }
                  return waUrl ? (
                    <a
                      key={slot}
                      href={waUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 hover:bg-emerald-600 hover:text-white transition text-xs font-bold"
                    >
                      <span className="flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> {slot}
                      </span>
                      <MessageCircle className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <div
                      key={slot}
                      className="px-3 py-2 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-semibold text-center"
                    >
                      {slot} Libre
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
      {booking && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="pb-title">
          <form onSubmit={submitBooking} className="bg-surface w-full max-w-md rounded-2xl p-6 space-y-4 text-sm">
            <div>
              <h2 id="pb-title" className="text-xl font-bold">Reservar {booking.fac.name}</h2>
              <p className="text-gray-600">
                {new Date(`${date}T12:00:00Z`).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}
                {" · "}
                {displayTime(booking.slot.start)} a {displayTime(booking.slot.end)} h
              </p>
            </div>
            <label className="block">
              <span className="block font-semibold mb-1">Tu nombre</span>
              <input required minLength={2} value={bookingForm.clientName} onChange={(e) => setBookingForm({ ...bookingForm, clientName: e.target.value })} className="w-full border rounded-lg px-3 py-2.5" autoFocus />
            </label>
            <label className="block">
              <span className="block font-semibold mb-1">Celular</span>
              <input type="tel" required minLength={6} value={bookingForm.clientPhone} onChange={(e) => setBookingForm({ ...bookingForm, clientPhone: e.target.value })} className="w-full border rounded-lg px-3 py-2.5" />
            </label>
            {booking.fac.capacity > 1 && (
              <label className="block">
                <span className="block font-semibold mb-1">Personas</span>
                <input type="number" min="1" max={booking.slot.remaining || booking.fac.capacity} value={bookingForm.partySize} onChange={(e) => setBookingForm({ ...bookingForm, partySize: e.target.value })} className="w-full border rounded-lg px-3 py-2.5" />
              </label>
            )}
            <p className="rounded-xl bg-gray-50 p-3 text-gray-700">
              Para confirmar se paga una seña de{" "}
              <strong>
                ${(Number(booking.fac.depositAmount) * (booking.fac.capacity > 1 ? Number(bookingForm.partySize) || 1 : 1)).toLocaleString("es-AR")}
              </strong>{" "}
              con Mercado Pago. El turno queda apartado 20 minutos mientras pagás.
            </p>
            {bookingError && <p role="alert" className="text-red-700">{bookingError}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setBooking(null)} className="px-4 py-2.5 rounded-xl border font-semibold cursor-pointer">
                Cancelar
              </button>
              <button type="submit" disabled={bookingBusy} className="px-5 py-2.5 rounded-xl bg-[#009ee3] text-white font-bold disabled:opacity-60 cursor-pointer">
                {bookingBusy ? "Abriendo Mercado Pago…" : "Pagar seña"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
