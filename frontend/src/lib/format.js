// Las fechas sin hora (YYYY-MM-DD) se formatean sin pasar por Date en UTC:
// new Date("2026-12-10") es medianoche UTC y en Argentina se ve como el 9/12.
export function formatDate(value) {
  if (!value) return "—";
  const m = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(value);
  return `${m[3]}/${m[2]}/${m[1]}`;
}

export function formatMoney(value) {
  return `$${Number(value || 0).toLocaleString("es-AR", {
    maximumFractionDigits: 2,
  })}`;
}

export function apiError(err, fallback = "Ocurrió un error inesperado") {
  const data = err?.response?.data;
  if (data?.errors?.length) {
    return data.errors.map((e) => e.message).join(" · ");
  }
  return data?.message || fallback;
}

export const MEMBER_STATUS = {
  active: { label: "Al día", className: "bg-emerald-100 text-emerald-800" },
  debtor: { label: "Con deuda", className: "bg-red-100 text-red-800" },
  suspended: { label: "Suspendido", className: "bg-amber-100 text-amber-800" },
  inactive: { label: "Baja", className: "bg-slate-200 text-slate-700" },
};
