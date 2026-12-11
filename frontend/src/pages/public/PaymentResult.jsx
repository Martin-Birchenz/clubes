import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, Clock, XCircle, Loader2 } from "lucide-react";
import api from "../../config/api";
import { useTenant } from "../../context/TenantContext";
import { formatDate, formatMoney } from "../../lib/format";
import { displayTime } from "../../lib/time";

/** Vuelta del checkout de Mercado Pago: muestra si el pago se acreditó. */
export default function PaymentResult() {
  const { tenant } = useTenant();
  const [params] = useSearchParams();
  const ref = params.get("ref") || params.get("external_reference");
  const paymentId = params.get("payment_id") || params.get("collection_id");
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (!ref) return undefined;
    let alive = true;
    api
      .get(`/public/c/${tenant.slug}/payments/${ref}`, { params: paymentId ? { payment_id: paymentId } : {} })
      .then(({ data: res }) => alive && setData(res.data))
      .catch((err) => alive && setError(err.response?.data?.message || "No pudimos consultar el pago"));
    return () => {
      alive = false;
    };
  }, [ref, paymentId, tenant.slug, tries]);

  // Mientras está pendiente, se vuelve a consultar unas veces
  useEffect(() => {
    if (data?.status !== "pending" || tries >= 6) return undefined;
    const t = setTimeout(() => setTries((n) => n + 1), 5000);
    return () => clearTimeout(t);
  }, [data, tries]);

  if (!ref) return <p className="py-10 text-center">Falta la referencia del pago.</p>;
  if (error) return <p role="alert" className="py-10 text-center text-red-700">{error}</p>;
  if (!data) {
    return (
      <p className="py-16 flex items-center justify-center gap-2 text-gray-600">
        <Loader2 className="h-5 w-5 animate-spin" /> Confirmando tu pago…
      </p>
    );
  }

  const ok = data.status === "approved" && !data.notes;
  const pending = data.status === "pending";
  const Icon = ok ? CheckCircle2 : pending ? Clock : XCircle;
  const color = ok ? "text-emerald-600" : pending ? "text-amber-600" : "text-red-600";

  return (
    <div className="max-w-lg mx-auto py-10">
      <div className="bg-surface border border-gray-200 rounded-2xl p-6 text-center space-y-3">
        <Icon className={`h-14 w-14 mx-auto ${color}`} aria-hidden="true" />
        <h1 className="text-2xl font-bold">
          {ok ? "¡Pago acreditado!" : pending ? "Pago en proceso" : data.notes ? "Pago recibido con observaciones" : "El pago no se completó"}
        </h1>
        <p className="text-gray-700">{data.description}</p>
        <p className="text-lg font-bold">{formatMoney(data.amount)}</p>

        {ok && data.kind === "member_fee" && data.paidUntil && (
          <p className="text-gray-700">Tu cuota quedó paga hasta el <strong>{formatDate(data.paidUntil)}</strong>.</p>
        )}
        {ok && data.kind === "reservation_deposit" && data.reservation && (
          <p className="text-gray-700">
            Tu turno del <strong>{formatDate(data.reservation.reservation_date)}</strong> a las{" "}
            <strong>{displayTime(data.reservation.start_time)}</strong> quedó confirmado.
          </p>
        )}
        {pending && <p className="text-gray-600">Mercado Pago todavía no lo confirmó. Esta página se actualiza sola.</p>}
        {data.notes && <p className="text-gray-700">{data.notes}. Comunicate con el club.</p>}
        {data.status === "rejected" && (
          <p className="text-gray-600">No se te cobró nada. Podés intentar de nuevo con otro medio de pago.</p>
        )}

        <div className="pt-2 flex flex-wrap justify-center gap-2">
          <Link to={`/c/${tenant.slug}/mi-carnet`} className="px-4 py-2.5 rounded-xl border font-semibold">
            Mi carnet
          </Link>
          <Link to={`/c/${tenant.slug}/turnos`} className="px-4 py-2.5 rounded-xl border font-semibold">
            Turnos
          </Link>
        </div>
      </div>
    </div>
  );
}
