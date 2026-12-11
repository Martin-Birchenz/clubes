import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Link2, Unlink, Loader2 } from "lucide-react";
import api from "../config/api";
import { notify } from "../lib/notify";
import { apiError, formatMoney } from "../lib/format";

const RESULT_MSG = {
  ok: ["success", "¡Listo! Mercado Pago quedó vinculado: los pagos llegan directo a la cuenta del club."],
  cancelled: ["info", "Cancelaste la vinculación con Mercado Pago."],
  invalid: ["error", "El enlace de vinculación venció. Probá de nuevo."],
  error: ["error", "Mercado Pago no confirmó la vinculación. Probá de nuevo en unos minutos."],
};

const STATUS = {
  approved: "Acreditado",
  pending: "Esperando pago",
  rejected: "Rechazado",
  cancelled: "Cancelado",
  expired: "Vencido",
};

/** Vincular la cuenta de Mercado Pago del club y ver los últimos cobros online. */
export default function MercadoPagoCard() {
  const [params, setParams] = useSearchParams();
  const [st, setSt] = useState(null);
  const [recent, setRecent] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = () =>
    api
      .get("/admin/mercadopago")
      .then(({ data }) => {
        setSt(data.data);
        if (data.data.connected) {
          api.get("/admin/payments/online").then(({ data: p }) => setRecent(p.data || [])).catch(() => {});
        }
      })
      .catch(() => setSt({ enabled: false }));

  useEffect(() => {
    load();
    const result = params.get("mp");
    if (result && RESULT_MSG[result]) {
      const [type, msg] = RESULT_MSG[result];
      notify[type](msg);
      params.delete("mp");
      setParams(params, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const connect = async () => {
    setBusy(true);
    try {
      const { data } = await api.post("/admin/mercadopago/connect");
      window.location.assign(data.data.url);
    } catch (err) {
      notify.error(apiError(err, "No se pudo iniciar la vinculación"));
      setBusy(false);
    }
  };

  const disconnect = async () => {
    if (!window.confirm("¿Desvincular Mercado Pago? Los socios no van a poder pagar online hasta volver a vincularlo.")) return;
    try {
      await api.delete("/admin/mercadopago");
      notify.success("Mercado Pago desvinculado");
      load();
    } catch (err) {
      notify.error(apiError(err, "No se pudo desvincular"));
    }
  };

  if (!st) return null;

  return (
    <section className="paper-card p-6 space-y-4 text-sm" aria-labelledby="mp-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="mp-title" className="text-xl">Cobros online con Mercado Pago</h2>
          <p className="text-ink-soft mt-1 max-w-xl">
            Los socios pagan la cuota y las señas de turnos desde la web del club. La plata va directo a la cuenta de
            Mercado Pago del club y el sistema la registra solo.
          </p>
        </div>
        {st.connected ? (
          <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 font-semibold">Vinculado</span>
        ) : (
          <span className="px-3 py-1 rounded-full bg-paper border border-paper-dash font-semibold">Sin vincular</span>
        )}
      </div>

      {!st.enabled ? (
        <p className="ticket p-3">Disponible cuando se aplique la actualización de base de datos 004.</p>
      ) : !st.configured ? (
        <p className="ticket p-3">
          La plataforma todavía no tiene configurada la aplicación de Mercado Pago. Avisale al administrador de SportCore.
        </p>
      ) : st.connected ? (
        <div className="flex flex-wrap items-center gap-3">
          <p>
            Cuenta de Mercado Pago N° <strong>{st.mpUserId}</strong>
            {st.testMode && " · modo prueba"}
          </p>
          <button type="button" onClick={disconnect} className="inline-flex items-center gap-1.5 min-h-11 px-3 border border-ink font-semibold cursor-pointer">
            <Unlink className="h-4 w-4" /> Desvincular
          </button>
        </div>
      ) : (
        <button type="button" onClick={connect} disabled={busy} className="inline-flex items-center gap-2 min-h-12 px-5 bg-[#009ee3] text-white font-bold disabled:opacity-60 cursor-pointer">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}
          Vincular mi Mercado Pago
        </button>
      )}

      {st.connected && recent.length > 0 && (
        <div>
          <h3 className="font-slab text-lg">Últimos cobros online</h3>
          <ul className="mt-2 divide-y divide-paper-line border-y border-paper-line">
            {recent.slice(0, 10).map((p) => (
              <li key={p.id} className="py-2.5 flex flex-wrap justify-between gap-2">
                <span className="min-w-0">
                  {p.description}
                  {p.notes && <span className="block text-[13px] text-red-800">{p.notes}</span>}
                </span>
                <span className="text-ink-soft whitespace-nowrap">
                  {formatMoney(p.amount)} · {STATUS[p.status] || p.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
