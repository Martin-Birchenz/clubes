import { useCallback, useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { MessageCircle, SkipForward, Check, X } from "lucide-react";
import api from "../../config/api";
import ClubHeader from "../../components/ClubHeader";
import { notify } from "../../lib/notify";
import { apiError, formatDate, formatMoney } from "../../lib/format";
import { whatsappUrl } from "../../lib/paymentLink";

const TEMPLATES = {
  expiring:
    "Hola {nombre}! Te escribimos de {club}: tu cuota vence el {vence} ({monto}). {pago}¡Gracias por acompañar al club!",
  overdue:
    "Hola {nombre}! Te escribimos de {club}: tu cuota venció el {vence}. Para seguir al día son {monto} por mes. {pago}Cualquier cosa, escribinos.",
};

const hasPhone = (m) => String(m.phone || "").replace(/\D/g, "").length >= 6;

export default function AdminNotices() {
  const { club } = useOutletContext() || {};
  const [kind, setKind] = useState("expiring");
  const [data, setData] = useState({ members: [], tracked: false });
  const [loading, setLoading] = useState(true);
  const [template, setTemplate] = useState(TEMPLATES.expiring);
  const [mpConnected, setMpConnected] = useState(false);
  const [includeNotified, setIncludeNotified] = useState(false);
  const [queue, setQueue] = useState(null); // { list, index, done }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data: res } = await api.get("/admin/notices", { params: { kind } });
      setData(res.data);
    } catch (err) {
      notify.error(apiError(err, "No se pudieron cargar los avisos"));
    } finally {
      setLoading(false);
    }
  }, [kind]);

  useEffect(() => {
    load();
    setTemplate(TEMPLATES[kind]);
  }, [kind, load]);

  useEffect(() => {
    api
      .get("/admin/mercadopago")
      .then(({ data: r }) => setMpConnected(Boolean(r.data?.connected)))
      .catch(() => {});
  }, []);

  const pending = useMemo(
    () => data.members.filter((m) => hasPhone(m) && (includeNotified || !m.notified_at)),
    [data.members, includeNotified],
  );
  const noPhone = data.members.filter((m) => !hasPhone(m));

  const render = (m, link) =>
    template
      .replaceAll("{nombre}", m.first_name)
      .replaceAll("{club}", club?.name || "el club")
      .replaceAll("{vence}", formatDate(m.paid_until))
      .replaceAll("{monto}", formatMoney(m.monthly_fee))
      .replaceAll("{pago}", link ? `Podés pagarla con Mercado Pago acá: ${link} ` : "")
      .replace(/\s+/g, " ")
      .trim();

  const current = queue ? queue.list[queue.index] : null;

  const sendCurrent = async () => {
    const m = current;
    // La ventana se abre en el mismo toque para que el navegador no la bloquee
    const win = window.open("", "_blank");
    let link = null;
    if (mpConnected) {
      try {
        const { data: r } = await api.post(`/admin/members/${m.id}/payment-link`, { months: 1 });
        link = r.data.initPoint;
      } catch {
        // sin link: se manda el aviso igual
      }
    }
    const url = whatsappUrl(m.phone, render(m, link));
    (win || window).location.assign(url);
    api.post("/admin/notices/sent", { memberId: m.id, kind }).catch(() => {});
    advance(true);
  };

  const advance = (sent) => {
    setQueue((q) => {
      const done = q.done + (sent ? 1 : 0);
      return q.index + 1 >= q.list.length ? { ...q, index: q.list.length, done } : { ...q, index: q.index + 1, done };
    });
  };

  const finish = () => {
    setQueue(null);
    load();
  };

  return (
    <div className="-m-4 md:-m-8">
      <ClubHeader pattern={club?.headerPattern} eyebrow={club?.name} title="Avisos de cuota" />

      <div className="p-4 md:p-8 lg:px-10 space-y-5">
        <div role="tablist" className="flex flex-wrap gap-1 border-b-2 border-ink">
          {[["expiring", "Vencen esta semana"], ["overdue", "Con deuda"]].map(([id, label]) => (
            <button key={id} role="tab" type="button" aria-selected={kind === id} onClick={() => setKind(id)} className={`min-h-11 px-4 font-semibold -mb-[2px] border-2 border-b-0 cursor-pointer ${kind === id ? "bg-paper-card border-ink" : "border-transparent text-ink-soft"}`}>
              {label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-5">
          <section className="paper-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl">
                {loading ? "Cargando…" : `${data.members.length} ${data.members.length === 1 ? "socio" : "socios"}`}
              </h2>
              {data.tracked && (
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" checked={includeNotified} onChange={(e) => setIncludeNotified(e.target.checked)} className="h-4 w-4" />
                  Incluir a los ya avisados
                </label>
              )}
            </div>
            {!loading && data.members.length === 0 && (
              <p className="mt-4 text-ink-soft">{kind === "expiring" ? "Nadie vence en los próximos 7 días." : "No hay socios con deuda en los últimos 90 días."}</p>
            )}
            <ul className="mt-3">
              {data.members.map((m) => (
                <li key={m.id} className="py-2.5 border-b border-dotted border-paper-dash last:border-0 flex flex-wrap justify-between gap-2">
                  <span>
                    <strong>N° {m.member_number} · {m.last_name}, {m.first_name}</strong>
                    <span className="block text-[13px] text-ink-soft">
                      {m.category_name} · {kind === "expiring" ? `vence el ${formatDate(m.paid_until)}` : `venció hace ${m.days_overdue} días`}
                    </span>
                  </span>
                  <span className="text-[13px] self-center">
                    {!hasPhone(m) ? (
                      <span className="text-red-800 font-semibold">Sin celular</span>
                    ) : m.notified_at ? (
                      <span className="inline-flex items-center gap-1 text-emerald-800 font-semibold">
                        <Check className="h-4 w-4" aria-hidden="true" /> Avisado {new Date(m.notified_at).toLocaleDateString("es-AR")}
                      </span>
                    ) : (
                      <span className="text-ink-soft">Sin avisar</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
            {!data.tracked && !loading && (
              <p className="mt-4 ticket p-3 text-sm">Para que el sistema recuerde a quién ya se avisó hay que aplicar la actualización de base de datos <strong>007</strong>.</p>
            )}
          </section>

          <aside className="space-y-4">
            <section className="ticket p-5 space-y-3 text-sm">
              <h2 className="font-slab text-xl">Mensaje</h2>
              <label className="block">
                <span className="sr-only">Texto del mensaje</span>
                <textarea rows="6" value={template} onChange={(e) => setTemplate(e.target.value)} className="w-full border border-paper-dash bg-paper-card p-3" />
              </label>
              <p className="text-ink-soft text-xs">
                Se reemplazan: {"{nombre}"}, {"{club}"}, {"{vence}"}, {"{monto}"} y {"{pago}"}
                {mpConnected ? " (link de pago de Mercado Pago)." : " (vacío: el club no tiene Mercado Pago vinculado)."}
              </p>
              <button
                type="button"
                disabled={pending.length === 0}
                onClick={() => setQueue({ list: pending, index: 0, done: 0 })}
                className="w-full min-h-12 bg-ink text-paper font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" /> Avisar a {pending.length} por WhatsApp
              </button>
              {noPhone.length > 0 && <p className="text-xs text-red-800">{noPhone.length} sin celular cargado: no se les puede avisar.</p>}
            </section>
          </aside>
        </div>
      </div>

      {queue && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Enviar avisos">
          <div className="bg-paper-card w-full max-w-md p-6 space-y-4 text-sm">
            <div className="flex items-start justify-between">
              <p className="eyebrow">
                {current ? `Aviso ${queue.index + 1} de ${queue.list.length}` : "Listo"}
              </p>
              <button type="button" onClick={finish} aria-label="Cerrar" className="p-1.5 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            {current ? (
              <>
                <h2 className="text-2xl">{current.first_name} {current.last_name}</h2>
                <p className="ticket p-3 whitespace-pre-line">{render(current, mpConnected ? "(link de pago)" : null)}</p>
                <p className="text-ink-soft text-xs">Se abre WhatsApp con el mensaje: mandalo y volvé a esta pestaña para seguir con el próximo.</p>
                <div className="flex gap-2">
                  <button type="button" onClick={() => advance(false)} className="min-h-12 px-4 border border-ink font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                    <SkipForward className="h-4 w-4" aria-hidden="true" /> Saltear
                  </button>
                  <button type="button" onClick={sendCurrent} className="flex-1 min-h-12 bg-[#1f8f4e] text-white font-bold inline-flex items-center justify-center gap-2 cursor-pointer">
                    <MessageCircle className="h-4 w-4" aria-hidden="true" /> Abrir WhatsApp
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-2xl">Avisos terminados</h2>
                <p>Se abrieron {queue.done} {queue.done === 1 ? "chat" : "chats"} de WhatsApp.</p>
                <button type="button" onClick={finish} className="w-full min-h-12 bg-ink text-paper font-bold cursor-pointer">Cerrar</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
