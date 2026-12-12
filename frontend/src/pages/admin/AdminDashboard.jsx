import { useEffect, useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import api from "../../config/api";
import ClubHeader from "../../components/ClubHeader";
import { notify } from "../../lib/notify";
import { apiError, formatDate, formatMoney } from "../../lib/format";
import { sendPaymentLink } from "../../lib/paymentLink";

const TODAY_LABEL = new Intl.DateTimeFormat("es-AR", {
  timeZone: "America/Argentina/Buenos_Aires",
  weekday: "long",
  day: "numeric",
  month: "long",
}).format(new Date());

const PAYMENT_BADGE = {
  paid: { label: "Pagado", className: "bg-emerald-100 text-emerald-900" },
  partial: { label: "Seña paga", className: "bg-emerald-100 text-emerald-900" },
  pending: { label: "Pago pendiente", className: "bg-amber-100 text-amber-900" },
};

/** Link de WhatsApp (gratis, lo manda la secretaría desde su teléfono). */
function whatsappLink(phone, text) {
  let digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return null;
  digits = digits.replace(/^0+/, "");
  if (!digits.startsWith("54")) digits = `549${digits}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

function Ticket({ label, value, hint, valueClass = "" }) {
  return (
    <div className="ticket p-[18px]">
      <p className="eyebrow">{label}</p>
      <p className={`font-slab text-[30px] sm:text-[40px] xl:text-[44px] leading-none mt-2.5 break-words ${valueClass}`}>
        {value}
      </p>
      {hint && <div className="mt-2 text-[13px] text-ink-soft">{hint}</div>}
    </div>
  );
}

export default function AdminDashboard() {
  const { club } = useOutletContext() || { club: {} };
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [mpConnected, setMpConnected] = useState(false);

  useEffect(() => {
    api
      .get("/admin/mercadopago")
      .then(({ data }) => setMpConnected(Boolean(data.data?.connected)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    api
      .get("/admin/dashboard/summary")
      .then((res) => setStats(res.data.data))
      .catch((err) => notify.error(apiError(err, "No se pudo cargar el resumen")))
      .finally(() => setLoading(false));
  }, []);

  const reservations = useMemo(() => stats?.upcomingReservations || [], [stats]);
  const disciplines = useMemo(() => {
    const map = new Map();
    reservations.forEach((r) => map.set(r.discipline_id, r.discipline_name));
    return [...map.entries()];
  }, [reservations]);
  const shown =
    filter === "all" ? reservations : reservations.filter((r) => r.discipline_id === filter);

  const m = stats?.members || {};
  // El backend sólo manda lo que el rol puede ver
  const vis = stats?.visibility || { members: true, bookings: true, canteen: true };
  const expiring = stats?.expiringMembers || [];

  return (
    <div className="-m-4 md:-m-8">
      <ClubHeader
        pattern={club?.headerPattern}
        eyebrow={`${club?.name || "El club"} · ${TODAY_LABEL}`}
        title="El club, hoy"
      >
        {vis.bookings && (
          <Link
            to="/admin/turnos"
            className="inline-flex items-center min-h-12 px-5 border-2 border-current font-bold text-[15px] hover:bg-white/10"
          >
            Nuevo turno
          </Link>
        )}
        {vis.members ? (
          <Link
            to="/admin/socios"
            className="inline-flex items-center min-h-12 px-5 border-2 border-white bg-white text-ink font-bold text-[15px] hover:bg-paper"
          >
            Cobrar cuota
          </Link>
        ) : vis.canteen ? (
          <Link
            to="/admin/cantina"
            className="inline-flex items-center min-h-12 px-5 border-2 border-white bg-white text-ink font-bold text-[15px] hover:bg-paper"
          >
            Ir a la cantina
          </Link>
        ) : null}
      </ClubHeader>

      <div className="p-4 md:p-8 lg:px-10 space-y-6">
        {loading ? (
          <p className="text-sm text-ink-soft py-6">Cargando el resumen del club...</p>
        ) : (
          <>
            <section aria-label="Resumen" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {vis.members && (<>
              <Ticket
                label="Socios al día"
                value={Number(m.active_count || 0)}
                hint={`de ${Number(m.total || 0)} vigentes`}
              />
              <Ticket
                label="Con deuda"
                value={Number(m.debtor_count || 0)}
                valueClass="text-club"
                hint={
                  <Link to="/admin/socios" className="underline underline-offset-2 hover:text-ink">
                    {Number(m.expiring_soon_count || 0)} vencen esta semana
                  </Link>
                }
              />
              <Ticket
                label="Recaudado este mes"
                value={formatMoney(stats?.monthlyFeesCollected)}
                hint={
                  Number(stats?.monthlyPaymentsCount) === 1
                    ? "1 cobro de cuota"
                    : `${stats?.monthlyPaymentsCount || 0} cobros de cuota`
                }
              />
              </>)}
              {!vis.bookings && vis.canteen && (
                <Ticket
                  label="Cantina"
                  value={Number(stats?.canteen?.open_boxes) > 0 ? formatMoney(stats.canteen.cash_in_registers) : "Cerrada"}
                  hint={Number(stats?.canteen?.open_boxes) > 0 ? "efectivo esperado en caja" : "Abrí la caja para empezar a vender"}
                />
              )}
              {vis.bookings && (
              <Ticket
                label="Turnos hoy"
                value={stats?.todayReservationsCount || 0}
                hint={
                  Number(stats?.canteen?.open_boxes) > 0
                    ? `Cantina abierta · ${formatMoney(stats.canteen.cash_in_registers)} en caja`
                    : "Cantina cerrada"
                }
              />
              )}
            </section>

            {vis.bookings && (
            <section className="paper-card p-5 md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-2xl">Turnos de hoy</h2>
                {disciplines.length > 1 && (
                  <div role="group" aria-label="Filtrar por disciplina" className="flex flex-wrap gap-1.5">
                    {[["all", "Todas"], ...disciplines].map(([id, name]) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={filter === id}
                        onClick={() => setFilter(id)}
                        className={`min-h-11 px-3.5 border border-ink text-sm font-semibold cursor-pointer ${
                          filter === id ? "bg-ink text-paper" : "bg-transparent hover:bg-paper"
                        }`}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {shown.length === 0 ? (
                <div className="mt-4 py-8 text-center text-ink-soft">
                  <p>No hay turnos confirmados para hoy.</p>
                  <Link to="/admin/turnos" className="mt-2 inline-block font-semibold text-ink underline">
                    Ir al turnero
                  </Link>
                </div>
              ) : (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[560px] border-collapse text-[15px]">
                    <thead>
                      <tr className="text-left eyebrow">
                        <th className="py-2 border-b-2 border-ink w-20">Hora</th>
                        <th className="py-2 border-b-2 border-ink">Espacio</th>
                        <th className="py-2 border-b-2 border-ink">Quién</th>
                        <th className="py-2 border-b-2 border-ink w-40">Pago</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shown.map((r) => {
                        const badge = PAYMENT_BADGE[r.payment_status] || PAYMENT_BADGE.pending;
                        return (
                          <tr key={r.id} className="border-b border-dotted border-paper-dash last:border-0">
                            <td className="py-3 font-slab text-[17px]">{r.start_time}</td>
                            <td className="py-3 pr-2">
                              <span className="font-semibold">{r.facility_name}</span>
                              <span className="block text-[13px] text-ink-soft">
                                {r.discipline_name} · hasta {r.end_time}
                              </span>
                            </td>
                            <td className="py-3 pr-2">
                              {r.client_name}
                              {r.reservation_type === "fixed_weekly" && (
                                <span className="block text-[13px] text-ink-soft">Turno fijo</span>
                              )}
                            </td>
                            <td className="py-3">
                              <span className={`px-2.5 py-1 rounded-full text-[13px] font-semibold ${badge.className}`}>
                                {badge.label}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            )}

            {vis.members && (
            <section className="paper-card p-5 md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-2xl">Vencen esta semana</h2>
                {expiring.length > 0 && (
                  <Link to="/admin/avisos" className="min-h-11 px-4 inline-flex items-center gap-2 bg-ink text-paper font-bold text-sm">
                    <MessageCircle className="h-4 w-4" aria-hidden="true" /> Avisar a todos
                  </Link>
                )}
              </div>
              {expiring.length === 0 ? (
                <p className="mt-3 text-ink-soft">Ningún socio vence en los próximos 7 días.</p>
              ) : (
                <ul className="mt-3">
                  {expiring.map((s) => {
                    const link = whatsappLink(
                      s.phone,
                      `Hola ${s.first_name}! Te escribimos de ${club?.name || "el club"}: tu cuota vence el ${formatDate(s.paid_until)}. Podés abonarla en secretaría o por transferencia. ¡Gracias!`,
                    );
                    return (
                      <li
                        key={s.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 border-b border-dotted border-paper-dash last:border-0"
                      >
                        <div>
                          <p className="font-semibold">
                            N° {s.member_number} · {s.last_name}, {s.first_name}
                          </p>
                          <p className="text-[13px] text-ink-soft">
                            {s.category_name} · vence el {formatDate(s.paid_until)}
                          </p>
                        </div>
                        {mpConnected ? (
                          <button
                            type="button"
                            onClick={() => sendPaymentLink({ member: s, months: 1, clubName: club?.name })}
                            className="inline-flex items-center gap-2 min-h-11 px-3.5 border border-ink text-sm font-semibold hover:bg-paper cursor-pointer"
                          >
                            <MessageCircle className="h-4 w-4" aria-hidden="true" />
                            Mandar link de pago
                          </button>
                        ) : link ? (
                          <a
                            href={link}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 min-h-11 px-3.5 border border-ink text-sm font-semibold hover:bg-paper"
                          >
                            <MessageCircle className="h-4 w-4" aria-hidden="true" />
                            Avisar por WhatsApp
                          </a>
                        ) : (
                          <span className="text-[13px] text-ink-soft">Sin celular cargado</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
