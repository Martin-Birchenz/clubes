import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Search, Copy, Check, MessageCircle, CreditCard, LogOut, Loader2 } from "lucide-react";
import api from "../../config/api";
import { formatDate, formatMoney } from "../../lib/format";
import { useTenant } from "../../context/TenantContext";
import { initials } from "../../lib/clubTheme";

const STATUS = {
  active: { stamp: "AL DÍA", title: "Cuota al día", tone: "text-emerald-900 bg-emerald-50 border-emerald-300" },
  debtor: { stamp: "CON DEUDA", title: "Cuota vencida", tone: "text-red-900 bg-red-50 border-red-300" },
  suspended: { stamp: "SUSPENDIDO", title: "Socio suspendido", tone: "text-amber-900 bg-amber-50 border-amber-300" },
  inactive: { stamp: "BAJA", title: "Socio dado de baja", tone: "text-ink bg-paper border-paper-dash" },
};

// El celular recuerda el carnet con un token firmado por el club (no el código)
const storageKey = (slug) => `cd_card_${slug}`;
const readToken = (slug) => {
  try {
    return localStorage.getItem(storageKey(slug));
  } catch {
    return null;
  }
};
const saveToken = (slug, token) => {
  try {
    if (token) localStorage.setItem(storageKey(slug), token);
    else localStorage.removeItem(storageKey(slug));
  } catch {
    /* almacenamiento no disponible: se pide el código cada vez */
  }
};

export default function MemberPortal() {
  const { tenant, theme, flags, contact } = useTenant();
  const [dni, setDni] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [member, setMember] = useState(null);
  const [error, setError] = useState(null);
  const [codeError, setCodeError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [months, setMonths] = useState(1);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState(null);

  // Carnet recordado en este celular
  useEffect(() => {
    const token = readToken(tenant.slug);
    if (!token) return;
    api
      .post(`/public/c/${tenant.slug}/my-card`, { cardToken: token })
      .then(({ data }) => setMember(data.data.member))
      .catch(() => saveToken(tenant.slug, null));
  }, [tenant.slug]);

  const search = async (e) => {
    e.preventDefault();
    const clean = dni.replace(/\D/g, "");
    if (!clean) return;
    setLoading(true);
    setError(null);
    setMember(null);
    try {
      const { data } = await api.get(`/public/c/${tenant.slug}/members/${clean}`);
      setMember(data.data);
    } catch (err) {
      setError(err.response?.data?.message || "No se encontró el socio");
    } finally {
      setLoading(false);
    }
  };

  const unlock = async (e) => {
    e.preventDefault();
    setCodeError(null);
    try {
      const { data } = await api.post(`/public/c/${tenant.slug}/members/${member.dni}/card`, {
        code: code.replace(/\D/g, ""),
      });
      saveToken(tenant.slug, data.data.cardToken);
      setMember(data.data.member);
      setCode("");
    } catch (err) {
      setCodeError(err.response?.data?.message || "Código incorrecto");
    }
  };

  const forget = () => {
    saveToken(tenant.slug, null);
    setMember(null);
    setDni("");
  };

  const payOnline = async () => {
    setPaying(true);
    setPayError(null);
    try {
      const { data } = await api.post(`/public/c/${tenant.slug}/members/${member.dni}/checkout`, { months });
      window.location.assign(data.data.initPoint);
    } catch (err) {
      setPayError(err.response?.data?.message || "No se pudo iniciar el pago. Probá de nuevo.");
      setPaying(false);
    }
  };

  const copyAlias = () => {
    navigator.clipboard?.writeText(member.bank_alias);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const wa = (text) =>
    contact?.whatsappSecretary
      ? `https://wa.me/${contact.whatsappSecretary.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`
      : null;

  const st = STATUS[member?.status] || STATUS.debtor;
  const showQr = flags.hasQrAccess && member?.qr_token;
  const needsCode = flags.hasQrAccess && member && !member.qr_token && member.cardProtected;

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <p className="eyebrow">{tenant.name}</p>
        <h1 className="mt-1 text-4xl">Mi carnet y cuota</h1>
      </div>

      {!member && (
        <form onSubmit={search} className="paper-card p-5 space-y-3">
          <label htmlFor="dni" className="block font-semibold">Tu DNI</label>
          <div className="flex gap-2">
            <input
              id="dni"
              inputMode="numeric"
              autoComplete="off"
              placeholder="Sin puntos"
              value={dni}
              onChange={(e) => setDni(e.target.value)}
              className="flex-1 min-w-0 border border-paper-dash bg-paper-card px-4 py-3 text-lg"
            />
            <button type="submit" disabled={loading} className="shrink-0 inline-flex items-center gap-2 px-5 bg-ink text-paper font-bold disabled:opacity-60 cursor-pointer">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Consultar
            </button>
          </div>
          {error && <p role="alert" className="text-red-800">{error}</p>}
        </form>
      )}

      {member && (
        <>
          {/* Carnet */}
          <section aria-label="Carnet de socio" className="relative overflow-hidden bg-club text-club-ink p-5 sm:p-6 shadow-[0_12px_28px_rgba(43,33,24,.22)] rounded-2xl">
            <div aria-hidden="true" className="absolute inset-x-0 top-0 h-2.5" style={{ background: "repeating-linear-gradient(90deg, rgba(255,255,255,.9) 0 16px, transparent 16px 32px)" }} />
            <div aria-hidden="true" className="absolute -right-10 -top-10 h-44 w-44 rounded-full border-[18px] border-white/10" />
            <div className="relative flex items-start justify-between gap-3 mt-1">
              <div>
                <p className="font-slab text-xl leading-tight">{tenant.name}</p>
                <p className="text-[11px] tracking-[0.16em] uppercase">Carnet de socio</p>
              </div>
              {theme?.logoUrl ? (
                <img src={theme.logoUrl} alt="" className="h-12 w-12 object-contain bg-white rounded p-1" />
              ) : (
                <span className="font-slab text-lg opacity-80">{initials(tenant.name)}</span>
              )}
            </div>
            <div className="relative mt-5 flex items-center gap-4">
              {showQr ? (
                <div className="bg-white p-2 rounded-lg shrink-0">
                  <QRCodeSVG value={member.qr_token} size={112} level="M" />
                </div>
              ) : null}
              <div className="min-w-0">
                <p className="text-xl font-bold leading-tight">{member.first_name} {member.last_name}</p>
                <p className="text-sm mt-1">N° {member.member_number} · {member.category_name}</p>
                <p className="text-sm">DNI {member.dni}</p>
                <p className="mt-3 inline-block px-2.5 py-0.5 border-2 border-current rounded font-bold text-xs tracking-[0.12em] -rotate-3">
                  {member.is_exempt && member.status === "active" ? "EXENTO" : st.stamp}
                </p>
              </div>
            </div>
          </section>

          {needsCode && (
            <form onSubmit={unlock} className="ticket p-5 space-y-3">
              <p className="font-slab text-xl">Ver el QR para entrar</p>
              <p className="text-ink-soft text-sm">
                Por seguridad, el QR se muestra con el código de 6 números que te da secretaría. Lo ponés una sola vez y
                queda guardado en este celular.
              </p>
              <div className="flex gap-2">
                <label className="sr-only" htmlFor="code">Código de 6 números</label>
                <input
                  id="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="000000"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  className="w-40 border border-paper-dash bg-paper-card px-4 py-3 text-xl tracking-[0.3em] font-mono"
                />
                <button type="submit" disabled={code.length !== 6} className="px-5 bg-ink text-paper font-bold disabled:opacity-50 cursor-pointer">
                  Ver carnet
                </button>
              </div>
              {codeError && <p role="alert" className="text-red-800 text-sm">{codeError}</p>}
              {wa(`Hola ${tenant.shortName}! Soy ${member.first_name} ${member.last_name} (DNI ${member.dni}). ¿Me pasan el código para ver mi carnet en la web?`) && (
                <a
                  href={wa(`Hola ${tenant.shortName}! Soy ${member.first_name} ${member.last_name} (DNI ${member.dni}). ¿Me pasan el código para ver mi carnet en la web?`)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" /> No tengo el código: pedírselo a secretaría
                </a>
              )}
            </form>
          )}

          {/* Estado de cuota */}
          <section className={`border-2 p-4 ${st.tone}`}>
            <p className="font-bold text-lg">{member.is_exempt ? "Categoría sin cuota" : st.title}</p>
            {member.paid_until && !member.is_exempt && (
              <p className="text-sm mt-0.5">Cuota paga hasta el <strong>{formatDate(member.paid_until)}</strong></p>
            )}
          </section>

          {!member.is_exempt && member.status !== "inactive" && (
            <section className="paper-card p-5 space-y-4">
              <div className="flex items-baseline justify-between">
                <h2 className="text-2xl">Pagar la cuota</h2>
                <p className="font-slab text-xl">{formatMoney(member.monthly_fee)}<span className="font-work text-sm text-ink-soft"> /mes</span></p>
              </div>

              {flags.onlinePayments && (
                <div className="space-y-2.5">
                  <label className="flex items-center justify-between gap-3">
                    <span className="font-semibold">Meses a pagar</span>
                    <select value={months} onChange={(e) => setMonths(Number(e.target.value))} className="border border-paper-dash bg-paper-card px-3 py-2">
                      {[1, 2, 3, 6, 12].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? "mes" : "meses"} · {formatMoney(Number(member.monthly_fee) * n)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button type="button" onClick={payOnline} disabled={paying} className="w-full inline-flex items-center justify-center gap-2 min-h-12 bg-[#009ee3] text-white font-bold disabled:opacity-60 cursor-pointer">
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                    {paying ? "Abriendo Mercado Pago…" : "Pagar con Mercado Pago"}
                  </button>
                  {payError && <p role="alert" className="text-sm text-red-800">{payError}</p>}
                  <p className="text-xs text-ink-soft">Se acredita solo y tu carnet se actualiza al instante.</p>
                </div>
              )}

              {member.bank_alias && (
                <div className="ticket p-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="eyebrow">Transferencia al alias</p>
                    <p className="font-mono font-bold text-lg">{member.bank_alias}</p>
                    {member.bank_holder_name && <p className="text-xs text-ink-soft">{member.bank_holder_name}</p>}
                  </div>
                  <button type="button" onClick={copyAlias} className="inline-flex items-center gap-1.5 min-h-10 px-3 border border-ink text-sm font-semibold cursor-pointer">
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? "Copiado" : "Copiar"}
                  </button>
                </div>
              )}
              {member.bank_alias &&
                wa(`Hola ${tenant.shortName}, soy ${member.first_name} ${member.last_name} (socio N° ${member.member_number}, DNI ${member.dni}). Les mando el comprobante de la cuota.`) && (
                  <a
                    href={wa(`Hola ${tenant.shortName}, soy ${member.first_name} ${member.last_name} (socio N° ${member.member_number}, DNI ${member.dni}). Les mando el comprobante de la cuota.`)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 font-semibold underline underline-offset-4"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" /> Mandar comprobante de transferencia
                  </a>
                )}
            </section>
          )}

          <button type="button" onClick={forget} className="inline-flex items-center gap-2 text-sm font-semibold underline underline-offset-4 cursor-pointer">
            <LogOut className="h-4 w-4" aria-hidden="true" />
            {readToken(tenant.slug) ? "Olvidar este carnet en este celular" : "Consultar otro DNI"}
          </button>
        </>
      )}
    </div>
  );
}
