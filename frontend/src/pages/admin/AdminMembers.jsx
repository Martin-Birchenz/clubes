import { useEffect, useRef, useState } from "react";
import {
  Search,
  Upload,
  DollarSign,
  CheckCircle2,
  AlertTriangle,
  UserPlus,
  Pencil,
} from "lucide-react";
import api from "../../config/api";
import MemberFormModal from "../../components/MemberFormModal";
import { useOutletContext } from "react-router-dom";
import { sendPaymentLink } from "../../lib/paymentLink";
import { notify } from "../../lib/notify";
import { apiError, formatDate, formatMoney, MEMBER_STATUS } from "../../lib/format";

export default function AdminMembers() {
  const [members, setMembers] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [importReport, setImportReport] = useState(null);
  const [payingMember, setPayingMember] = useState(null);
  const [months, setMonths] = useState(1);
  const [method, setMethod] = useState("efectivo");
  const [amount, setAmount] = useState("");
  const [paying, setPaying] = useState(false);
  const [categories, setCategories] = useState([]);
  const [editing, setEditing] = useState(null); // null | "new" | socio
  const { club } = useOutletContext() || {};
  const [mpConnected, setMpConnected] = useState(false);
  useEffect(() => {
    api
      .get("/admin/mercadopago")
      .then(({ data }) => setMpConnected(Boolean(data.data?.connected)))
      .catch(() => {});
  }, []);

  const fileInputRef = useRef(null);

  const loadMembers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/admin/members", {
        params: { search, status: statusFilter },
      });
      setMembers(data.data || []);
    } catch (err) {
      notify.error(apiError(err, "No se pudo cargar el padrón"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMembers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  useEffect(() => {
    api
      .get("/admin/members/categories")
      .then(({ data }) => setCategories(data.data || []))
      .catch(() => {});
  }, []);

  const openPayment = (m) => {
    setPayingMember(m);
    setMonths(1);
    setAmount(String(Number(m.monthly_fee) || ""));
  };

  const changeMonths = (n) => {
    setMonths(n);
    setAmount(String(Number(payingMember.monthly_fee) * n));
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadMembers();
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    setImporting(true);
    setImportReport(null);

    try {
      const { data } = await api.post("/admin/members/import", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setImportReport(data.data);
      loadMembers();
    } catch (err) {
      notify.error(apiError(err, "Error al importar planilla"));
    } finally {
      setImporting(false);
      e.target.value = "";
    }
  };

  const handleConfirmPayment = async (e) => {
    e.preventDefault();
    if (!payingMember) return;

    setPaying(true);
    try {
      const { data } = await api.post(`/admin/members/${payingMember.id}/payments`, {
        amount: Number(amount),
        monthsCovered: Number(months),
        paymentMethod: method,
      });
      notify.success(
        `Cobro registrado. Cuota paga hasta el ${formatDate(data.data?.newPaidUntil)}`,
      );
      setPayingMember(null);
      setMonths(1);
      loadMembers();
    } catch (err) {
      notify.error(apiError(err, "Error al registrar el cobro"));
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Padrón de Socios y Tesorería</h2>
          <p className="text-sm text-slate-500">
            Gestión de cuotas, estado de cuenta e importación masiva desde Excel
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={categories.length === 0}
            onClick={() => setEditing("new")}
            className="inline-flex items-center gap-2 bg-club text-club-ink px-4 py-2.5 rounded-md text-sm font-semibold hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            <UserPlus className="h-4 w-4" /> Nuevo socio
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={importing}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 bg-ink text-paper px-4 py-2.5 rounded-md text-sm font-semibold hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            {importing ? "Procesando Excel..." : "Importar Padrón (.xlsx)"}
          </button>
        </div>
      </div>

      {/* Reporte de Importación Zod */}
      {importReport && (
        <div className="bg-paper-card border border-paper-line rounded-md p-4 shadow-xs space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="font-bold flex items-center gap-2 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              Importación completada ({importReport.totalRows} filas leídas)
            </span>
            <button
              onClick={() => setImportReport(null)}
              className="text-xs text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              Cerrar
            </button>
          </div>
          <p className="text-slate-600">
            Nuevos: <strong>{importReport.imported}</strong> • Actualizados:{" "}
            <strong>{importReport.updated}</strong> • Con errores:{" "}
            <strong className="text-red-600">{importReport.failed}</strong>
          </p>
          {importReport.errors?.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-800 max-h-32 overflow-y-auto space-y-1">
              {importReport.errors.map((err, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    Fila {err.row} (DNI {err.dni}): {err.reasons.join(", ")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Filtros y Buscador */}
      <div className="bg-paper-card p-4 rounded-md border border-paper-line flex flex-col sm:flex-row gap-3">
        <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar socio"
            placeholder="Buscar por DNI, apellido, nombre o N° socio..."
            className="flex-1 border border-paper-dash rounded-lg px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 bg-ink text-paper px-4 py-2 rounded-lg text-sm font-medium cursor-pointer"
          >
            <Search className="h-4 w-4" /> Buscar
          </button>
        </form>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filtrar por estado"
          className="border border-paper-dash rounded-lg px-3 py-2 text-sm"
        >
          <option value="">Todos los estados</option>
          <option value="active">Al día</option>
          <option value="debtor">Con deuda</option>
          <option value="suspended">Suspendidos</option>
          <option value="inactive">Dados de baja</option>
        </select>
      </div>

      {/* Tabla de Socios */}
      <div className="bg-paper-card rounded-md border border-paper-line overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-paper text-slate-600 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">N° / DNI</th>
                <th className="px-4 py-3">Socio</th>
                <th className="px-4 py-3">Categoría</th>
                <th className="px-4 py-3">Vigencia</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Cobranza</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-paper-line">
              {loading ? (
                <tr>
                  <td
                    colSpan="6"
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    Cargando padrón...
                  </td>
                </tr>
              ) : members.length === 0 ? (
                <tr>
                  <td
                    colSpan="6"
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    {search || statusFilter
                      ? "Ningún socio coincide con la búsqueda."
                      : 'No hay socios cargados todavía. Usá "Nuevo socio" o "Importar Padrón (.xlsx)".'}
                  </td>
                </tr>
              ) : (
                members.map((m) => (
                  <tr key={m.id} className="hover:bg-paper">
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs text-slate-500">
                        #{m.member_number}
                      </div>
                      <div className="font-semibold">{m.dni}</div>
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {m.last_name}, {m.first_name}
                    </td>
                    <td className="px-4 py-3">
                      <div>{m.category_name}</div>
                      <div className="text-xs text-slate-500">
                        {m.is_exempt ? "Exenta" : `${formatMoney(m.monthly_fee)}/mes`}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {formatDate(m.paid_until)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          (MEMBER_STATUS[m.status] || MEMBER_STATUS.debtor).className
                        }`}
                      >
                        {(MEMBER_STATUS[m.status] || MEMBER_STATUS.debtor).label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() => setEditing(m)}
                        aria-label={`Editar a ${m.first_name} ${m.last_name}`}
                        className="inline-flex items-center gap-1 border border-paper-dash px-2.5 py-1.5 rounded-lg text-xs font-semibold hover:bg-paper cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Ficha
                      </button>
                      {!m.is_exempt && m.status !== "inactive" && (
                        <button
                          type="button"
                          onClick={() => openPayment(m)}
                          className="inline-flex items-center gap-1 bg-club text-club-ink px-3 py-1.5 rounded-lg text-xs font-semibold hover:opacity-90 cursor-pointer"
                        >
                          <DollarSign className="h-3.5 w-3.5" /> Cobrar Cuota
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Cobro Rápido de Cuota */}
      {payingMember && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-paper-card rounded-md max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold">
              Registrar Cobro — {payingMember.last_name},{" "}
              {payingMember.first_name}
            </h3>

            <form onSubmit={handleConfirmPayment} className="space-y-4 text-sm">
              <div>
                <label className="block font-medium mb-1">
                  Meses a abonar (Adelantos)
                </label>
                <select
                  value={months}
                  onChange={(e) => changeMonths(Number(e.target.value))}
                  className="w-full border rounded-lg px-3 py-2"
                >
                  {[1, 2, 3, 6, 12].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? "mes" : "meses"} ($
                      {(Number(payingMember.monthly_fee) * n).toLocaleString(
                        "es-AR",
                      )}
                      )
                    </option>
                  ))}
                </select>
              </div>

              <label className="block">
                <span className="block font-medium mb-1">Importe cobrado</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2"
                />
                <span className="text-xs text-slate-500">
                  Ajustalo si hay descuento, recargo o pago parcial.
                </span>
              </label>

              <div>
                <label className="block font-medium mb-1">Medio de Pago</label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2"
                >
                  <option value="efectivo">Efectivo en Secretaría</option>
                  <option value="transferencia">Transferencia Bancaria</option>
                  <option value="debito">Débito / Posnet</option>
                  <option value="mercadopago">Mercado Pago</option>
                </select>
              </div>

              {mpConnected && (
                <div className="ticket p-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[13px]">¿No está en el club? Mandale un link para pagar con Mercado Pago.</span>
                  <button
                    type="button"
                    onClick={() => sendPaymentLink({ member: payingMember, months, clubName: club?.name })}
                    className="min-h-10 px-3 border border-ink text-[13px] font-semibold cursor-pointer"
                  >
                    Mandar link de pago
                  </button>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setPayingMember(null)}
                  className="px-4 py-2 rounded-lg border cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={paying}
                  className="px-4 py-2 rounded-lg bg-club text-club-ink font-semibold hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                  {paying ? "Registrando..." : "Confirmar Cobro"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {editing && (
        <MemberFormModal
          member={editing === "new" ? null : editing}
          categories={categories}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            loadMembers();
          }}
        />
      )}
    </div>
  );
}
