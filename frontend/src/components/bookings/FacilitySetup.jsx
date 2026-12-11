import { useEffect, useState } from "react";
import { Plus, Trash2, Copy, Loader2 } from "lucide-react";
import api from "../../config/api";
import { notify } from "../../lib/notify";
import { apiError, formatMoney } from "../../lib/format";
import { TIME_OPTIONS, WEEKDAYS, durationLabel } from "../../lib/time";

const slugify = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const DURATIONS = [30, 45, 60, 90, 120, 180];
const field = "w-full border border-paper-dash bg-paper-card px-3 py-2.5";

/** Editor de horarios y reglas de un espacio. */
function FacilityConfig({ facilityId, onSaved }) {
  const [cfg, setCfg] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    api
      .get(`/admin/facilities/${facilityId}/config`)
      .then(({ data }) => {
        if (!alive) return;
        const d = data.data;
        setCfg({
          name: d.name,
          defaultPrice: Number(d.default_price),
          memberDiscountPercent: d.member_discount_percent,
          slotMinutes: d.slot_minutes,
          stepMinutes: d.slot_step_minutes,
          depositAmount: Number(d.deposit_amount),
          capacity: d.capacity,
          isPublic: d.is_public,
          hours: d.hours.map((h) => ({ ...h })),
          disciplineName: d.discipline_name,
        });
      })
      .catch((err) => notify.error(apiError(err, "No se pudo cargar la configuración")));
    return () => {
      alive = false;
    };
  }, [facilityId]);

  if (!cfg) return <p className="py-6 text-ink-soft">Cargando…</p>;

  const set = (k) => (e) =>
    setCfg((p) => ({
      ...p,
      [k]: e.target.type === "checkbox" ? e.target.checked : e.target.type === "number" || e.target.tagName === "SELECT" ? Number(e.target.value) : e.target.value,
    }));

  const dayRanges = (day) => cfg.hours.filter((h) => h.weekday === day);
  const updateRange = (day, idx, key, value) =>
    setCfg((p) => {
      let n = -1;
      return {
        ...p,
        hours: p.hours.map((h) => {
          if (h.weekday !== day) return h;
          n += 1;
          return n === idx ? { ...h, [key]: value } : h;
        }),
      };
    });
  const addRange = (day) =>
    setCfg((p) => ({ ...p, hours: [...p.hours, { weekday: day, open: "18:00", close: "23:00" }] }));
  const removeRange = (day, idx) =>
    setCfg((p) => {
      let n = -1;
      return {
        ...p,
        hours: p.hours.filter((h) => {
          if (h.weekday !== day) return true;
          n += 1;
          return n !== idx;
        }),
      };
    });
  const copyMondayToWeekdays = () =>
    setCfg((p) => {
      const monday = p.hours.filter((h) => h.weekday === 1);
      const others = p.hours.filter((h) => h.weekday < 1 || h.weekday > 5);
      const copies = [2, 3, 4, 5].flatMap((d) => monday.map((h) => ({ ...h, weekday: d })));
      return { ...p, hours: [...others, ...monday, ...copies] };
    });

  const save = async () => {
    setSaving(true);
    try {
      await api.put(`/admin/facilities/${facilityId}/config`, {
        name: cfg.name,
        defaultPrice: cfg.defaultPrice,
        memberDiscountPercent: cfg.memberDiscountPercent,
        slotMinutes: cfg.slotMinutes,
        stepMinutes: cfg.stepMinutes,
        depositAmount: cfg.depositAmount,
        capacity: cfg.capacity,
        isPublic: cfg.isPublic,
        hours: cfg.hours,
      });
      notify.success("Horarios guardados");
      onSaved?.();
    } catch (err) {
      notify.error(apiError(err, "No se pudo guardar"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 text-sm">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <label className="block">
          <span className="block font-semibold mb-1">Nombre</span>
          <input value={cfg.name} onChange={set("name")} className={field} />
        </label>
        <label className="block">
          <span className="block font-semibold mb-1">Duración del turno</span>
          <select value={cfg.slotMinutes} onChange={set("slotMinutes")} className={field}>
            {[...new Set([...DURATIONS, cfg.slotMinutes])].sort((a, b) => a - b).map((m) => (
              <option key={m} value={m}>{durationLabel(m)}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="block font-semibold mb-1">Los turnos empiezan cada</span>
          <select value={cfg.stepMinutes} onChange={set("stepMinutes")} className={field}>
            {[...new Set([15, 30, 60, 90, cfg.stepMinutes])].sort((a, b) => a - b).map((m) => (
              <option key={m} value={m}>{durationLabel(m)}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="block font-semibold mb-1">{cfg.capacity > 1 ? "Precio por persona" : "Precio del turno"}</span>
          <input type="number" min="0" value={cfg.defaultPrice} onChange={set("defaultPrice")} className={field} />
        </label>
        <label className="block">
          <span className="block font-semibold mb-1">Seña para reservar</span>
          <input type="number" min="0" value={cfg.depositAmount} onChange={set("depositAmount")} className={field} />
          <span className="text-xs text-ink-soft">0 = sin seña</span>
        </label>
        <label className="block">
          <span className="block font-semibold mb-1">Descuento socios (%)</span>
          <input type="number" min="0" max="100" value={cfg.memberDiscountPercent} onChange={set("memberDiscountPercent")} className={field} />
        </label>
        <label className="block">
          <span className="block font-semibold mb-1">Lugares por turno</span>
          <input type="number" min="1" max="500" value={cfg.capacity} onChange={set("capacity")} className={field} />
          <span className="text-xs text-ink-soft">1 = cancha exclusiva. Más de 1 = cupo (pileta, gimnasio).</span>
        </label>
        <label className="flex items-center gap-2.5 font-semibold sm:col-span-2 cursor-pointer">
          <input type="checkbox" checked={cfg.isPublic} onChange={set("isPublic")} className="h-5 w-5" />
          Mostrar los turnos libres en la web del club
        </label>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-slab text-xl">Horarios de apertura</h3>
          <button type="button" onClick={copyMondayToWeekdays} className="inline-flex items-center gap-1.5 min-h-11 px-3 border border-ink font-semibold cursor-pointer">
            <Copy className="h-4 w-4" /> Copiar lunes a martes–viernes
          </button>
        </div>
        <div className="mt-3 divide-y divide-paper-line border-y border-paper-line">
          {[1, 2, 3, 4, 5, 6, 0].map((day) => {
            const ranges = dayRanges(day);
            return (
              <div key={day} className="py-3 flex flex-wrap items-center gap-3">
                <span className="w-24 font-semibold">{WEEKDAYS[day]}</span>
                {ranges.length === 0 && <span className="text-ink-soft">Cerrado</span>}
                {ranges.map((r, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1.5">
                    <select aria-label={`${WEEKDAYS[day]} apertura`} value={r.open} onChange={(e) => updateRange(day, idx, "open", e.target.value)} className="border border-paper-dash bg-paper-card px-2 py-2">
                      {TIME_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                    a
                    <select aria-label={`${WEEKDAYS[day]} cierre`} value={r.close} onChange={(e) => updateRange(day, idx, "close", e.target.value)} className="border border-paper-dash bg-paper-card px-2 py-2">
                      {TIME_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                    <button type="button" onClick={() => removeRange(day, idx)} aria-label={`Quitar franja del ${WEEKDAYS[day]}`} className="p-2 text-ink-soft hover:text-ink cursor-pointer">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </span>
                ))}
                <button type="button" onClick={() => addRange(day)} className="inline-flex items-center gap-1 text-[13px] font-semibold underline underline-offset-2 cursor-pointer">
                  <Plus className="h-3.5 w-3.5" /> {ranges.length ? "Otra franja" : "Abrir"}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex justify-end">
        <button type="button" onClick={save} disabled={saving} className="min-h-12 px-6 bg-ink text-paper font-bold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Guardar horarios
        </button>
      </div>
    </div>
  );
}

/** Pestaña "Espacios y horarios": disciplinas, canchas y su configuración. */
export default function FacilitySetup({ disciplines, facilities, scheduleEnabled, onChanged }) {
  const [selected, setSelected] = useState(facilities[0]?.id || null);
  const [newDisc, setNewDisc] = useState("");
  const [newFac, setNewFac] = useState({ disciplineId: disciplines[0]?.id || "", name: "", defaultPrice: "" });

  useEffect(() => {
    if (!selected && facilities[0]) setSelected(facilities[0].id);
  }, [facilities, selected]);

  const createDiscipline = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post("/admin/disciplines", { name: newDisc.trim(), slug: slugify(newDisc) });
      notify.success(`Disciplina "${data.data.name}" creada`);
      setNewDisc("");
      setNewFac((p) => ({ ...p, disciplineId: data.data.id }));
      onChanged();
    } catch (err) {
      notify.error(apiError(err, "No se pudo crear la disciplina"));
    }
  };

  const createFacility = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post("/admin/facilities", {
        disciplineId: Number(newFac.disciplineId),
        name: newFac.name.trim(),
        defaultPrice: Number(newFac.defaultPrice) || 0,
      });
      notify.success(`"${data.data.name}" creado. Ahora cargale los horarios.`);
      setNewFac((p) => ({ ...p, name: "", defaultPrice: "" }));
      setSelected(data.data.id);
      onChanged();
    } catch (err) {
      notify.error(apiError(err, "No se pudo crear el espacio"));
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="space-y-5">
        <section className="paper-card p-5">
          <h2 className="text-xl">Canchas y espacios</h2>
          {facilities.length === 0 ? (
            <p className="mt-2 text-sm text-ink-soft">Todavía no hay espacios. Creá una disciplina y después su cancha.</p>
          ) : (
            <ul className="mt-3 space-y-1">
              {facilities.map((f) => (
                <li key={f.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(f.id)}
                    aria-current={selected === f.id}
                    className={`w-full text-left px-3 py-2.5 border-l-[6px] cursor-pointer ${
                      selected === f.id ? "bg-paper border-club font-bold" : "border-transparent hover:bg-paper"
                    }`}
                  >
                    {f.name}
                    <span className="block text-[13px] font-normal text-ink-soft">
                      {f.disciplineName} · {formatMoney(f.price)}
                      {scheduleEnabled && !f.hasHours && " · sin horarios"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <form onSubmit={createDiscipline} className="paper-card p-5 space-y-3 text-sm">
          <h3 className="font-slab text-lg">Nueva disciplina</h3>
          <input required minLength={2} value={newDisc} onChange={(e) => setNewDisc(e.target.value)} placeholder="Ej: Pádel, Natación, Básquet" className={field} aria-label="Nombre de la disciplina" />
          <button type="submit" className="min-h-11 px-4 bg-ink text-paper font-bold cursor-pointer">Crear disciplina</button>
        </form>

        {disciplines.length > 0 && (
          <form onSubmit={createFacility} className="paper-card p-5 space-y-3 text-sm">
            <h3 className="font-slab text-lg">Nueva cancha o espacio</h3>
            <label className="block">
              <span className="block font-semibold mb-1">Disciplina</span>
              <select value={newFac.disciplineId} onChange={(e) => setNewFac({ ...newFac, disciplineId: e.target.value })} className={field}>
                {disciplines.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="block font-semibold mb-1">Nombre</span>
              <input required minLength={2} value={newFac.name} onChange={(e) => setNewFac({ ...newFac, name: e.target.value })} placeholder="Ej: Cancha 1, Pileta" className={field} />
            </label>
            <label className="block">
              <span className="block font-semibold mb-1">Precio del turno</span>
              <input type="number" min="0" value={newFac.defaultPrice} onChange={(e) => setNewFac({ ...newFac, defaultPrice: e.target.value })} className={field} />
            </label>
            <button type="submit" className="min-h-11 px-4 bg-ink text-paper font-bold cursor-pointer">Crear espacio</button>
          </form>
        )}
      </div>

      <section className="lg:col-span-2 paper-card p-5 md:p-6">
        {!scheduleEnabled ? (
          <div className="text-sm space-y-2">
            <h2 className="text-xl">Horarios por cancha</h2>
            <p>
              Para configurar horarios, duración de turnos, señas y cupos hay que aplicar la actualización de base de
              datos <strong>003</strong>. Mientras tanto podés seguir cargando turnos a mano desde la agenda.
            </p>
          </div>
        ) : selected ? (
          <FacilityConfig key={selected} facilityId={selected} onSaved={onChanged} />
        ) : (
          <p className="text-ink-soft">Elegí o creá un espacio para configurar sus horarios.</p>
        )}
      </section>
    </div>
  );
}
