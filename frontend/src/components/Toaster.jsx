import { useEffect, useState } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { subscribe } from "../lib/notify";

const STYLES = {
  success: { icon: CheckCircle2, className: "border-emerald-200 bg-emerald-50 text-emerald-900" },
  error: { icon: AlertCircle, className: "border-red-200 bg-red-50 text-red-900" },
  info: { icon: Info, className: "border-slate-200 bg-white text-slate-900" },
};

export default function Toaster() {
  const [toasts, setToasts] = useState([]);

  useEffect(
    () =>
      subscribe((toast) => {
        setToasts((prev) => [...prev.slice(-3), toast]);
        setTimeout(
          () => setToasts((prev) => prev.filter((t) => t.id !== toast.id)),
          toast.type === "error" ? 7000 : 4000,
        );
      }),
    [],
  );

  return (
    <div
      aria-live="polite"
      className="fixed z-[100] bottom-4 right-4 left-4 sm:left-auto sm:w-96 space-y-2 pointer-events-none"
    >
      {toasts.map((t) => {
        const { icon: Icon, className } = STYLES[t.type] || STYLES.info;
        return (
          <div
            key={t.id}
            role={t.type === "error" ? "alert" : "status"}
            className={`pointer-events-auto flex items-start gap-2 rounded-xl border px-4 py-3 text-sm shadow-lg ${className}`}
          >
            <Icon className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
            <p className="flex-1">{t.message}</p>
            <button
              type="button"
              aria-label="Cerrar aviso"
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              className="opacity-60 hover:opacity-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
