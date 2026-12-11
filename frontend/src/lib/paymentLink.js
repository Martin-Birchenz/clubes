import api from "../config/api";
import { notify } from "./notify";
import { apiError, formatMoney } from "./format";

export function whatsappUrl(phone, text) {
  let digits = String(phone || "").replace(/\D/g, "").replace(/^0+/, "");
  if (!digits) return null;
  if (!digits.startsWith("54")) digits = `549${digits}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/**
 * Genera un link de pago de Mercado Pago para la cuota del socio y lo abre en
 * WhatsApp (o lo copia si el socio no tiene celular cargado).
 * La ventana se abre antes de la llamada para que el navegador no la bloquee.
 */
export async function sendPaymentLink({ member, months = 1, clubName = "el club" }) {
  const hasPhone = Boolean(String(member.phone || "").replace(/\D/g, ""));
  const win = hasPhone ? window.open("", "_blank") : null;
  try {
    const { data } = await api.post(`/admin/members/${member.id}/payment-link`, { months });
    const { initPoint, amount } = data.data;
    const text = `Hola ${member.first_name}! Te escribimos de ${clubName}. Podés pagar tu cuota (${months} ${
      months === 1 ? "mes" : "meses"
    }, ${formatMoney(amount)}) con Mercado Pago desde este link: ${initPoint}`;
    if (win) {
      win.location.href = whatsappUrl(member.phone, text);
    } else {
      await navigator.clipboard?.writeText(initPoint);
      notify.success("Link de pago copiado. El socio no tiene celular cargado: pegalo donde quieras.");
    }
    return initPoint;
  } catch (err) {
    win?.close();
    notify.error(apiError(err, "No se pudo generar el link de pago"));
    return null;
  }
}
