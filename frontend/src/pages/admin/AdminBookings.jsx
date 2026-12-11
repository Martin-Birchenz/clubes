import { useCallback, useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { ChevronLeft, ChevronRight, Plus, Repeat } from "lucide-react";
import api from "../../config/api";
import ClubHeader from "../../components/ClubHeader";
import BookingModal from "../../components/bookings/BookingModal";
import FacilitySetup from "../../components/bookings/FacilitySetup";
import { notify } from "../../lib/notify";
import { apiError, formatDate, formatMoney } from "../../lib/format";
import { addDays, displayTime, longDate, todayAR, WEEKDAYS, durationLabel } from "../../lib/time";

const PAYMENT = {
  pending: { label: "Pago pendiente", className: "bg-amber-100 text-amber-900" },
  partial: { label: "Seña paga", className: "bg-emerald-100 text-emerald-900" },
  paid: { label: "Pagado", className: "bg-emerald-100 text-emerald-900" },
};

const TABS = [
  ["agenda", "Agenda del día"],
  ["fijos", "Turnos fijos"],
  ["espacios", "Canchas y horarios"],
];

/** Normaliza un espacio de /admin/facilities (sin migración 003) al formato de la agenda. */
const legacyFacility = (f) => ({
  id: f.id,
  name: f.name,
  disciplineId: f.discipline_id,
  disciplineName: f.discipline_name,
  price: Number(f.default_price),
  slotMinutes: 60,
  capacity: 1,
  depositAmount: 0,
  hasHours: false,
  slots: [],
  reservations: [],
});

function ReservationRow({ r, onUpdate }) {
  const badge =
    r.status === "pending_payment"
      ? { label: "Esperando seña online", className: "bg-sky-100 text-sky-900" }
      : PAYMENT[r.payment_status] || PAYMENT.pending;
  return (
    <li className="py-3 flex flex-wrap items-center justify-between gap-3 border-b border-dotted border-paper-dash last:border-0">
      <div className="min-w-0">
        <p className="font-semibold">
          <span className="font-slab text-base mr-2">{displayTime(r.start_time)}</span>
          {r.client_name}
          {r.party_size > 1 && <span className="text-ink-soft font-normal"> · {r.party_size} personas</span>}
        </p>
        <p className="text-[13px] text-ink-soft">
          hasta {displayTime(r.end_time)} · {formatMoney(r.final_price)}
          {r.series_id && " · turno fijo"}
          {r.client_phone && ` · ${r.client_phone}`}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className={`px-2.5 py-1 rounded-full text-[13px] font-semibold ${badge.className}`}>{badge.label}</span>
        {r.payment_status !== "paid" && (
          <button type="button" onClick={() => onUpdate(r.id, { paymentStatus: "paid" })} className="min-h-10 px-3 border border-ink text-[13px] font-semibold cursor-pointer hover:bg-paper">
            Cobrado
          </button>
        )}
        <button
          type="button"
          onClick={() => window.confirm(`¿Cancelar el turno de ${r.client_name}?`) && onUpdate(r.id, { status: "cancelled" })}
          className="min-h-10 px-3 text-[13px] font-semibold underline underline-offset-2 cursor-pointer"
        >
          Cancelar
        </button>
      </div>
    </li>
  );
}

export default function AdminBookings() {
  const { club } = useOutletContext() || { club: {} };
  const [tab, setTab] = useState("agenda");
  const [date, setDate] = useState(todayAR());
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [disciplines, setDisciplines] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [series, setSeries] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data: st }, { data: disc }] = await Promise.all([
        api.get("/admin/schedule/status"),
        api.get("/admin/disciplines"),
      ]);
      setDisciplines(disc.data || []);
      setScheduleEnabled(st.data.enabled);
      if (st.data.enabled) {
        const { data } = await api.get("/admin/availability", { params: { date } });
        setFacilities(data.data.facilities);
      } else {
        const [{ data: fac }, { data: res }] = await Promise.all([
          api.get("/admin/facilities"),
          api.get("/admin/reservations", { params: { date } }),
        ]);
        const list = (fac.data || []).map(legacyFacility);
        (res.data || [])
          .filter((r) => r.status === "confirmed")
          .forEach((r) => list.find((f) => f.id === r.facility_id)?.reservations.push(r));
        setFacilities(list);
      }
    } catch (err) {
      notify.error(apiError(err, "No se pudo cargar el turnero"));
    } finally {
      setLoading(false);
    }
  }, [date]);

  const loadSeries = useCallback(async () => {
    try {
      const { data } = await api.get("/admin/reservation-series");
      setSeries(data.data || []);
    } catch (err) {
      notify.error(apiError(err, "No se pudieron cargar los turnos fijos"));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (tab === "fijos" && scheduleEnabled) loadSeries();
  }, [tab, scheduleEnabled, loadSeries]);

  const disciplineFilters = useMemo(() => {
    const map = new Map();
    facilities.forEach((f) => map.set(f.disciplineId, f.disciplineName));
    return [...map.entries()];
  }, [facilities]);
  const shown = filter === "all" ? facilities : facilities.filter((f) => f.disciplineId === filter);

  const updateReservation = async (id, body) => {
    try {
      await api.patch(`/admin/reservations/${id}`, body);
      notify.success(body.status === "cancelled" ? "Turno cancelado" : "Turno actualizado");
      load();
    } catch (err) {
      notify.error(apiError(err, "No se pudo actualizar el turno"));
    }
  };

  const cancelSeries = async (s) => {
    if (!window.confirm(`¿Dar de baja el turno fijo de ${s.client_name}? Se cancelan los turnos desde hoy.`)) return;
    try {
      const { data } = await api.post(`/admin/reservation-series/${s.id}/cancel`, { fromDate: todayAR() });
      notify.success(data.message);
      loadSeries();
      load();
    } catch (err) {
      notify.error(apiError(err, "No se pudo dar de baja"));
    }
  };

  return (
    <div className="-m-4 md:-m-8">
      <ClubHeader pattern={club?.headerPattern} eyebrow={club?.name} title="Turnos y clases">
        {facilities.length > 0 && (
          <button
            type="button"
            onClick={() => setModal({ facilityId: shown[0]?.id, date, start: "18:00" })}
            className="inline-flex items-center gap-2 min-h-12 px-5 border-2 border-white bg-white text-ink font-bold text-[15px] cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> Nuevo turno
          </button>
        )}
      </ClubHeader>

      <div className="p-4 md:p-8 lg:px-10 space-y-6">
        <div role="tablist" aria-label="Secciones del turnero" className="flex flex-wrap gap-1 border-b-2 border-ink">
          {TABS.map(([id, label]) => (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`min-h-11 px-4 font-semibold cursor-pointer -mb-[2px] border-2 border-b-0 ${
                tab === id ? "bg-paper-card border-ink" : "border-transparent text-ink-soft hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {!scheduleEnabled && !loading && (
          <p className="ticket p-4 text-sm">
            Turnero básico: los turnos se cargan a mano. Para ver turnos libres por horario, turnos fijos y cupos hay que
            aplicar la actualización de base de datos <strong>003</strong>.
          </p>
        )}

        {tab === "agenda" && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setDate(addDays(date, -1))} aria-label="Día anterior" className="h-11 w-11 inline-flex items-center justify-center border border-ink cursor-pointer hover:bg-paper-card">
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <label className="relative">
                  <span className="sr-only">Fecha</span>
                  <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="h-11 border border-ink bg-paper-card px-3" />
                </label>
                <button type="button" onClick={() => setDate(addDays(date, 1))} aria-label="Día siguiente" className="h-11 w-11 inline-flex items-center justify-center border border-ink cursor-pointer hover:bg-paper-card">
                  <ChevronRight className="h-5 w-5" />
                </button>
                {date !== todayAR() && (
                  <button type="button" onClick={() => setDate(todayAR())} className="h-11 px-3 font-semibold underline underline-offset-2 cursor-pointer">
                    Hoy
                  </button>
                )}
                <span className="hidden sm:inline font-slab text-lg first-letter:uppercase ml-2">{longDate(date)}</span>
              </div>
              {disciplineFilters.length > 1 && (
                <div role="group" aria-label="Filtrar por disciplina" className="flex flex-wrap gap-1.5">
                  {[["all", "Todas"], ...disciplineFilters].map(([id, name]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={filter === id}
                      onClick={() => setFilter(id)}
                      className={`min-h-11 px-3.5 border border-ink text-sm font-semibold cursor-pointer ${
                        filter === id ? "bg-ink text-paper" : "hover:bg-paper-card"
                      }`}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {loading ? (
              <p className="text-ink-soft">Cargando turnos…</p>
            ) : facilities.length === 0 ? (
              <div className="paper-card p-8 text-center">
                <p className="font-slab text-xl">Todavía no hay canchas ni espacios</p>
                <p className="mt-2 text-ink-soft">Creá la primera disciplina y su cancha para empezar a tomar turnos.</p>
                <button type="button" onClick={() => setTab("espacios")} className="mt-4 min-h-11 px-5 bg-ink text-paper font-bold cursor-pointer">
                  Configurar canchas
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                {shown.map((f) => (
                  <section key={f.id} className="paper-card p-5" aria-label={`${f.disciplineName} ${f.name}`}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h2 className="text-xl">{f.name}</h2>
                      <p className="text-[13px] text-ink-soft">
                        {f.disciplineName} · {durationLabel(f.slotMinutes)} · {formatMoney(f.price)}
                        {f.capacity > 1 && ` por persona · ${f.capacity} lugares`}
                      </p>
                    </div>

                    {scheduleEnabled && (
                      f.hasHours ? (
                        f.slots.length === 0 ? (
                          <p className="mt-3 text-sm text-ink-soft">Cerrado este día.</p>
                        ) : (
                          <>
                          <p className="mt-3 text-[13px] text-ink-soft">Tocá un horario libre para reservarlo. Los tachados están ocupados.</p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {f.slots.map((s) =>
                              s.available ? (
                                <button
                                  key={s.start}
                                  type="button"
                                  onClick={() => setModal({ facilityId: f.id, date, start: s.start, end: s.end })}
                                  className="min-h-11 px-3 border border-ink bg-paper-card text-sm font-semibold hover:bg-ink hover:text-paper cursor-pointer"
                                  title={`Reservar ${s.label}`}
                                >
                                  {displayTime(s.start)}
                                  {f.capacity > 1 && <span className="ml-1 font-normal">· {s.remaining}</span>}
                                </button>
                              ) : (
                                <span
                                  key={s.start}
                                  className={`min-h-11 px-3 inline-flex items-center text-sm border border-paper-line bg-paper line-through ${
                                    s.past ? "text-ink-soft/60" : "text-ink-soft"
                                  }`}
                                  title={s.past ? "Horario pasado" : "Ocupado"}
                                >
                                  {displayTime(s.start)}
                                </span>
                              ),
                            )}
                          </div>
                          </>
                        )
                      ) : (
                        <p className="mt-3 text-sm">
                          Sin horarios cargados.{" "}
                          <button type="button" onClick={() => setTab("espacios")} className="font-semibold underline cursor-pointer">
                            Configurarlos
                          </button>
                        </p>
                      )
                    )}

                    {f.reservations.length > 0 ? (
                      <ul className="mt-4">
                        {f.reservations.map((r) => (
                          <ReservationRow key={r.id} r={r} onUpdate={updateReservation} />
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-4 text-sm text-ink-soft">Sin reservas para este día.</p>
                    )}

                    {!scheduleEnabled && (
                      <button type="button" onClick={() => setModal({ facilityId: f.id, date, start: "18:00" })} className="mt-3 min-h-11 px-4 border border-ink font-semibold cursor-pointer">
                        Cargar turno
                      </button>
                    )}
                  </section>
                ))}
              </div>
            )}
          </>
        )}

        {tab === "fijos" && (
          <section className="paper-card p-5 md:p-6">
            <h2 className="text-2xl">Turnos fijos</h2>
            <p className="text-sm text-ink-soft mt-1">
              Se crean desde "Nuevo turno" marcando "Turno fijo". Reservan la misma cancha, el mismo día y horario cada semana.
            </p>
            {!scheduleEnabled ? (
              <p className="mt-4 text-sm">Disponible cuando se aplique la actualización 003.</p>
            ) : series.length === 0 ? (
              <p className="mt-6 text-ink-soft">No hay turnos fijos activos.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-[15px]">
                  <thead>
                    <tr className="text-left eyebrow">
                      <th className="py-2 border-b-2 border-ink">Día y hora</th>
                      <th className="py-2 border-b-2 border-ink">Espacio</th>
                      <th className="py-2 border-b-2 border-ink">Quién</th>
                      <th className="py-2 border-b-2 border-ink">Hasta</th>
                      <th className="py-2 border-b-2 border-ink text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {series.map((s) => (
                      <tr key={s.id} className="border-b border-dotted border-paper-dash last:border-0">
                        <td className="py-3 pr-2">
                          <span className="inline-flex items-center gap-1.5 font-semibold">
                            <Repeat className="h-4 w-4" aria-hidden="true" />
                            {WEEKDAYS[s.weekday]} {displayTime(s.start_time)}
                          </span>
                          <span className="block text-[13px] text-ink-soft">hasta las {displayTime(s.end_time)}</span>
                        </td>
                        <td className="py-3 pr-2">
                          {s.facility_name}
                          <span className="block text-[13px] text-ink-soft">{s.discipline_name}</span>
                        </td>
                        <td className="py-3 pr-2">
                          {s.client_name}
                          <span className="block text-[13px] text-ink-soft">{s.client_phone}</span>
                        </td>
                        <td className="py-3 pr-2">
                          {formatDate(s.end_date)}
                          <span className="block text-[13px] text-ink-soft">{s.upcoming} turnos por delante</span>
                        </td>
                        <td className="py-3 text-right">
                          <button type="button" onClick={() => cancelSeries(s)} className="min-h-10 px-3 border border-ink text-[13px] font-semibold cursor-pointer hover:bg-paper">
                            Dar de baja
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {tab === "espacios" && (
          <FacilitySetup
            disciplines={disciplines}
            facilities={facilities}
            scheduleEnabled={scheduleEnabled}
            onChanged={load}
          />
        )}
      </div>

      {modal && (
        <BookingModal
          facilities={facilities}
          preset={modal}
          scheduleEnabled={scheduleEnabled}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            load();
            if (scheduleEnabled) loadSeries();
          }}
        />
      )}
    </div>
  );
}
