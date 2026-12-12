import { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Plus, X, Loader2, HeartPulse, Check, Pencil } from "lucide-react";
import api from "../../config/api";
import ClubHeader from "../../components/ClubHeader";
import { useAuth } from "../../context/AuthContext";
import { notify } from "../../lib/notify";
import { apiError, formatDate, formatMoney } from "../../lib/format";
import { todayAR } from "../../lib/time";
import { whatsappUrl } from "../../lib/paymentLink";

const field = "w-full border border-paper-dash bg-paper-card px-3 py-2.5";

const age = (birth) => {
  if (!birth) return null;
  const [y, m, d] = birth.split("-").map(Number);
  const [ty, tm, td] = todayAR().split("-").map(Number);
  return ty - y - (tm < m || (tm === m && td < d) ? 1 : 0);
};

function Modal({ title, onClose, onSubmit, busy, submitLabel, children, wide }) {
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <form onSubmit={onSubmit} className={`bg-paper-card w-full ${wide ? "max-w-xl" : "max-w-md"} max-h-[92vh] overflow-y-auto p-6 space-y-4 text-sm`}>
        <div className="flex items-start justify-between">
          <h2 className="text-2xl">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="p-1.5 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="min-h-11 px-4 border border-ink font-semibold cursor-pointer">Cancelar</button>
          <button type="submit" disabled={busy} className="min-h-11 px-5 bg-ink text-paper font-bold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}

function GroupForm({ value, onChange, disciplines, extra }) {
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value });
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <label className="block">
        <span className="block font-semibold mb-1">Disciplina</span>
        <select required value={value.disciplineId} onChange={set("disciplineId")} className={field}>
          {disciplines.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </label>
      <label className="block">
        <span className="block font-semibold mb-1">Nombre del grupo</span>
        <input required minLength={2} value={value.name} onChange={set("name")} placeholder="Ej: Sub-10, Adultos" className={field} />
      </label>
      <label className="block">
        <span className="block font-semibold mb-1">Profe</span>
        <input value={value.coachName} onChange={set("coachName")} className={field} />
      </label>
      <label className="block">
        <span className="block font-semibold mb-1">Días y horarios</span>
        <input value={value.scheduleSummary} onChange={set("scheduleSummary")} placeholder="Ej: Lun y Mié 18 h" className={field} />
      </label>
      <label className="block">
        <span className="block font-semibold mb-1">Cuota mensual</span>
        <input type="number" min="0" value={value.monthlyFee} onChange={set("monthlyFee")} className={field} />
        <span className="text-xs text-ink-soft">0 = sin cuota (incluida en la de socio)</span>
      </label>
      {extra && (
        <>
          <label className="block">
            <span className="block font-semibold mb-1">Cupo</span>
            <input type="number" min="1" value={value.capacity} onChange={set("capacity")} placeholder="Sin límite" className={field} />
          </label>
          <label className="block">
            <span className="block font-semibold mb-1">Edades</span>
            <input value={value.ageRange} onChange={set("ageRange")} placeholder="Ej: 8 a 10 años" className={field} />
          </label>
          <label className="flex items-center gap-2.5 font-semibold cursor-pointer self-end pb-2">
            <input type="checkbox" checked={value.isPublic} onChange={(e) => onChange({ ...value, isPublic: e.target.checked })} className="h-5 w-5" />
            Mostrar en la web del club
          </label>
        </>
      )}
    </div>
  );
}

const groupPayload = (g) => ({
  disciplineId: Number(g.disciplineId),
  name: g.name,
  coachName: g.coachName || null,
  scheduleSummary: g.scheduleSummary || null,
  monthlyFee: Number(g.monthlyFee) || 0,
  capacity: g.capacity === "" || g.capacity === null ? null : Number(g.capacity),
  ageRange: g.ageRange || null,
  isPublic: g.isPublic,
});

export default function AdminClasses() {
  const { club } = useOutletContext() || {};
  const { hasModule } = useAuth();
  const canManage = hasModule(["bookings", "members"]);
  const canCharge = hasModule(["members", "finance"]);

  const [features, setFeatures] = useState({ attendance: false });
  const [groups, setGroups] = useState([]);
  const [disciplines, setDisciplines] = useState([]);
  const [selected, setSelected] = useState(null);
  const [tab, setTab] = useState("alumnos");
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState(null);
  const [attDate, setAttDate] = useState(todayAR());
  const [present, setPresent] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // {type, ...}
  const [busy, setBusy] = useState(false);

  const loadGroups = useCallback(async () => {
    try {
      const [f, g, d] = await Promise.all([
        api.get("/admin/classes/features"),
        api.get("/admin/classes/groups"),
        canManage ? api.get("/admin/disciplines") : Promise.resolve({ data: { data: [] } }),
      ]);
      setFeatures(f.data.data);
      setGroups(g.data.data || []);
      setDisciplines(d.data.data || []);
      setSelected((cur) => cur ?? g.data.data?.find((x) => x.is_active)?.id ?? null);
    } catch (err) {
      notify.error(apiError(err, "No se pudieron cargar los grupos"));
    } finally {
      setLoading(false);
    }
  }, [canManage]);

  const loadStudents = useCallback(async () => {
    if (!selected) return;
    try {
      const { data } = await api.get(`/admin/classes/groups/${selected}/students`);
      setStudents(data.data || []);
    } catch (err) {
      notify.error(apiError(err, "No se pudieron cargar los alumnos"));
    }
  }, [selected]);

  const loadAttendance = useCallback(async () => {
    if (!selected || !features.attendance) return;
    try {
      const { data } = await api.get(`/admin/classes/groups/${selected}/attendance`, { params: { date: attDate } });
      setAttendance(data.data);
      // Si todavía no se tomó, arranca con todos presentes (lo más rápido de corregir)
      setPresent(new Set(data.data.students.filter((s) => (data.data.taken ? s.present : true)).map((s) => s.id)));
    } catch (err) {
      notify.error(apiError(err, "No se pudo cargar la asistencia"));
    }
  }, [selected, attDate, features.attendance]);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);
  useEffect(() => {
    loadStudents();
  }, [loadStudents]);
  useEffect(() => {
    if (tab === "asistencia") loadAttendance();
  }, [tab, loadAttendance]);

  const group = groups.find((g) => g.id === selected);

  const submit = async (e, fn, ok) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await fn();
      notify.success(data.message || ok);
      setModal(null);
      await loadGroups();
      await loadStudents();
      return data;
    } catch (err) {
      notify.error(apiError(err, "No se pudo guardar"));
    } finally {
      setBusy(false);
    }
  };

  const saveAttendance = async () => {
    setBusy(true);
    try {
      const { data } = await api.put(`/admin/classes/groups/${selected}/attendance`, { date: attDate, presentIds: [...present] });
      notify.success(data.message);
      loadAttendance();
      loadStudents();
    } catch (err) {
      notify.error(apiError(err, "No se pudo guardar la asistencia"));
    } finally {
      setBusy(false);
    }
  };

  const newGroup = () =>
    setModal({
      type: "group",
      value: { disciplineId: disciplines[0]?.id || "", name: "", coachName: "", scheduleSummary: "", monthlyFee: 0, capacity: "", ageRange: "", isPublic: true },
    });

  return (
    <div className="-m-4 md:-m-8">
      <ClubHeader pattern={club?.headerPattern} eyebrow={club?.name} title="Escuelitas y clases">
        {canManage && disciplines.length > 0 && (
          <button type="button" onClick={newGroup} className="inline-flex items-center gap-2 min-h-12 px-5 border-2 border-white bg-white text-ink font-bold text-[15px] cursor-pointer">
            <Plus className="h-4 w-4" aria-hidden="true" /> Nuevo grupo
          </button>
        )}
      </ClubHeader>

      <div className="p-4 md:p-8 lg:px-10 space-y-5">
        {!features.attendance && !loading && (
          <p className="ticket p-4 text-sm">
            Para tomar asistencia y cobrar la cuota de la actividad hay que aplicar la actualización de base de datos <strong>006</strong>.
          </p>
        )}

        {loading ? (
          <p className="text-ink-soft">Cargando…</p>
        ) : groups.length === 0 ? (
          <div className="paper-card p-8 text-center">
            <p className="font-slab text-xl">Todavía no hay grupos</p>
            <p className="mt-2 text-ink-soft">
              {canManage
                ? disciplines.length
                  ? "Creá el primero: por ejemplo Fútbol Sub-10, Natación adultos o Vóley femenino."
                  : "Primero creá una disciplina en Turnos y clases › Canchas y horarios."
                : "Pedile a secretaría que arme los grupos."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-5">
            <nav aria-label="Grupos" className="space-y-2">
              {groups.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelected(g.id)}
                  aria-current={selected === g.id}
                  className={`w-full text-left p-3.5 border-l-[6px] cursor-pointer ${selected === g.id ? "bg-paper-card border-club" : "border-transparent hover:bg-paper-card"} ${g.is_active ? "" : "opacity-60"}`}
                >
                  <span className="eyebrow block">{g.discipline_name}</span>
                  <span className="font-slab text-lg block">{g.name}</span>
                  <span className="text-[13px] text-ink-soft block">
                    {g.students}{g.capacity ? ` de ${g.capacity}` : ""} alumnos
                    {Number(g.debtors) > 0 && ` · ${g.debtors} deben`}
                    {!g.is_active && " · cerrado"}
                  </span>
                </button>
              ))}
            </nav>

            {group && (
              <section className="paper-card p-5 md:p-6 min-w-0">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="eyebrow">{group.discipline_name}{group.age_range ? ` · ${group.age_range}` : ""}</p>
                    <h2 className="text-3xl">{group.name}</h2>
                    <p className="text-ink-soft mt-1">
                      {[group.schedule_summary, group.coach_name && `Profe: ${group.coach_name}`, Number(group.monthly_fee) > 0 ? `${formatMoney(group.monthly_fee)}/mes` : "Sin cuota aparte"]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  {canManage && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setModal({
                            type: "editGroup",
                            value: {
                              disciplineId: group.discipline_id,
                              name: group.name,
                              coachName: group.coach_name || "",
                              scheduleSummary: group.schedule_summary || "",
                              monthlyFee: Number(group.monthly_fee),
                              capacity: group.capacity ?? "",
                              ageRange: group.age_range || "",
                              isPublic: group.is_public,
                            },
                          })
                        }
                        className="min-h-11 px-3 inline-flex items-center gap-1.5 border border-ink font-semibold cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" /> Editar
                      </button>
                      {group.is_active && (
                        <button type="button" onClick={() => setModal({ type: "student", value: { fullName: "", dni: "", birthDate: "", guardianName: "", phone: "", medicalNotes: "" } })} className="min-h-11 px-4 bg-ink text-paper font-bold cursor-pointer">
                          Inscribir alumno
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div role="tablist" className="mt-5 flex gap-1 border-b-2 border-ink">
                  {[["alumnos", "Alumnos"], ["asistencia", "Asistencia"]].map(([id, label]) => (
                    <button key={id} role="tab" type="button" aria-selected={tab === id} onClick={() => setTab(id)} className={`min-h-11 px-4 font-semibold -mb-[2px] border-2 border-b-0 cursor-pointer ${tab === id ? "bg-paper border-ink" : "border-transparent text-ink-soft"}`}>
                      {label}
                    </button>
                  ))}
                </div>

                {tab === "alumnos" && (
                  students.length === 0 ? (
                    <p className="mt-5 text-ink-soft">Todavía no hay alumnos inscriptos.</p>
                  ) : (
                    <div className="mt-3 overflow-x-auto">
                      <table className="w-full min-w-[640px] border-collapse text-[15px]">
                        <thead>
                          <tr className="text-left eyebrow">
                            <th className="py-2 border-b border-ink">Alumno</th>
                            <th className="py-2 border-b border-ink">Contacto</th>
                            <th className="py-2 border-b border-ink">Asistencia</th>
                            <th className="py-2 border-b border-ink">Cuota</th>
                            <th className="py-2 border-b border-ink text-right">Acciones</th>
                          </tr>
                        </thead>
                        <tbody>
                          {students.map((s) => {
                            const years = age(s.birth_date);
                            const wa = whatsappUrl(s.phone, `Hola${s.guardian_name ? ` ${s.guardian_name}` : ""}! Te escribimos de ${club?.name || "el club"} por ${s.full_name} (${group.name}).`);
                            return (
                              <tr key={s.id} className={`border-b border-dotted border-paper-dash last:border-0 align-top ${s.status === "inactive" ? "opacity-50" : ""}`}>
                                <td className="py-3 pr-3">
                                  <p className="font-semibold">{s.full_name}</p>
                                  <p className="text-[13px] text-ink-soft">
                                    {[years !== null && `${years} años`, s.dni && `DNI ${s.dni}`, s.member_id && "Socio"].filter(Boolean).join(" · ")}
                                  </p>
                                  {s.medical_notes && (
                                    <p className="mt-1 inline-flex items-start gap-1 text-[13px] text-red-900">
                                      <HeartPulse className="h-4 w-4 shrink-0" aria-hidden="true" /> {s.medical_notes}
                                    </p>
                                  )}
                                </td>
                                <td className="py-3 pr-3 text-[13px]">
                                  {s.guardian_name && <p>{s.guardian_name}</p>}
                                  {wa ? <a href={wa} target="_blank" rel="noreferrer" className="underline">{s.phone}</a> : s.phone}
                                </td>
                                <td className="py-3 pr-3 text-[13px]">{s.attendance_pct === null ? "—" : `${s.attendance_pct}% (30 días)`}</td>
                                <td className="py-3 pr-3 text-[13px]">
                                  {s.status === "inactive" ? (
                                    "Baja"
                                  ) : Number(group.monthly_fee) === 0 ? (
                                    "—"
                                  ) : s.status === "debtor" ? (
                                    <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-900 font-semibold">Debe</span>
                                  ) : (
                                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-semibold">Al día</span>
                                  )}
                                  {s.paid_until && <span className="block text-ink-soft mt-1">hasta {formatDate(s.paid_until)}</span>}
                                </td>
                                <td className="py-3 text-right">
                                  <div className="inline-flex flex-wrap justify-end gap-1.5">
                                    {canCharge && features.attendance && s.status !== "inactive" && Number(group.monthly_fee) > 0 && (
                                      <button type="button" onClick={() => setModal({ type: "pay", student: s, months: 1, amount: Number(group.monthly_fee), method: "efectivo" })} className="min-h-10 px-2.5 bg-club text-club-ink text-[13px] font-semibold cursor-pointer">
                                        Cobrar
                                      </button>
                                    )}
                                    {canManage && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          (s.status === "inactive" || window.confirm(`¿Dar de baja a ${s.full_name} del grupo?`)) &&
                                          api
                                            .patch(`/admin/classes/students/${s.id}`, { status: s.status === "inactive" ? "active" : "inactive" })
                                            .then(() => { loadStudents(); loadGroups(); })
                                            .catch((err) => notify.error(apiError(err, "No se pudo actualizar")))
                                        }
                                        className="min-h-10 px-2.5 border border-ink text-[13px] font-semibold cursor-pointer"
                                      >
                                        {s.status === "inactive" ? "Reincorporar" : "Baja"}
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )
                )}

                {tab === "asistencia" && (
                  !features.attendance ? (
                    <p className="mt-5">Disponible cuando se aplique la actualización 006.</p>
                  ) : !attendance ? (
                    <p className="mt-5 text-ink-soft">Cargando…</p>
                  ) : (
                    <div className="mt-4 space-y-4">
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="flex items-center gap-2 font-semibold">
                          Clase del
                          <input type="date" max={todayAR()} value={attDate} onChange={(e) => e.target.value && setAttDate(e.target.value)} className="border border-ink bg-paper-card px-3 h-11" />
                        </label>
                        <span className="text-ink-soft text-sm">
                          {attendance.taken ? "Asistencia ya tomada: podés corregirla." : "Tocá a los que faltaron."}
                        </span>
                      </div>
                      {attendance.students.length === 0 ? (
                        <p className="text-ink-soft">No hay alumnos activos en el grupo.</p>
                      ) : (
                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {attendance.students.map((s) => {
                            const on = present.has(s.id);
                            return (
                              <li key={s.id}>
                                <button
                                  type="button"
                                  aria-pressed={on}
                                  onClick={() =>
                                    setPresent((prev) => {
                                      const next = new Set(prev);
                                      if (next.has(s.id)) next.delete(s.id);
                                      else next.add(s.id);
                                      return next;
                                    })
                                  }
                                  className={`w-full min-h-14 px-4 flex items-center justify-between gap-3 border-2 text-left cursor-pointer ${on ? "border-emerald-700 bg-emerald-50" : "border-paper-dash bg-paper text-ink-soft"}`}
                                >
                                  <span>
                                    <span className="font-semibold block">{s.full_name}</span>
                                    {s.medical_notes && <span className="text-[12px] text-red-900 block">⚕ {s.medical_notes}</span>}
                                  </span>
                                  <span className={`shrink-0 inline-flex items-center gap-1 text-sm font-bold ${on ? "text-emerald-800" : ""}`}>
                                    {on ? <><Check className="h-4 w-4" aria-hidden="true" /> Presente</> : "Ausente"}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                      <div className="flex justify-end">
                        <button type="button" onClick={saveAttendance} disabled={busy || attendance.students.length === 0} className="min-h-12 px-6 bg-ink text-paper font-bold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer">
                          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Guardar asistencia ({present.size} de {attendance.students.length})
                        </button>
                      </div>
                    </div>
                  )
                )}
              </section>
            )}
          </div>
        )}
      </div>

      {modal?.type === "group" && (
        <Modal wide title="Nuevo grupo" onClose={() => setModal(null)} busy={busy} submitLabel="Crear grupo"
          onSubmit={async (e) => {
            const data = await submit(e, () => api.post("/admin/classes/groups", groupPayload(modal.value)), "Grupo creado");
            if (data?.data?.id) setSelected(data.data.id);
          }}>
          <GroupForm value={modal.value} onChange={(v) => setModal({ ...modal, value: v })} disciplines={disciplines} extra={features.attendance} />
        </Modal>
      )}

      {modal?.type === "editGroup" && (
        <Modal wide title={`Editar ${group?.name}`} onClose={() => setModal(null)} busy={busy} submitLabel="Guardar"
          onSubmit={(e) => submit(e, () => api.patch(`/admin/classes/groups/${selected}`, groupPayload(modal.value)), "Grupo actualizado")}>
          <GroupForm value={modal.value} onChange={(v) => setModal({ ...modal, value: v })} disciplines={disciplines} extra={features.attendance} />
          <button
            type="button"
            onClick={() =>
              api
                .patch(`/admin/classes/groups/${selected}`, { isActive: !group.is_active })
                .then(() => { setModal(null); loadGroups(); notify.success(group.is_active ? "Grupo cerrado" : "Grupo reabierto"); })
                .catch((err) => notify.error(apiError(err, "No se pudo actualizar")))
            }
            className="text-sm font-semibold underline underline-offset-4 cursor-pointer"
          >
            {group?.is_active ? "Cerrar el grupo (no se pueden inscribir más alumnos)" : "Reabrir el grupo"}
          </button>
        </Modal>
      )}

      {modal?.type === "student" && (
        <Modal wide title={`Inscribir en ${group?.name}`} onClose={() => setModal(null)} busy={busy} submitLabel="Inscribir"
          onSubmit={(e) => {
            const v = modal.value;
            return submit(e, () => api.post(`/admin/classes/groups/${selected}/students`, { ...v, dni: v.dni || null, birthDate: v.birthDate || null }), "Alumno inscripto");
          }}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              ["fullName", "Nombre y apellido *", { required: true, minLength: 3 }],
              ["dni", "DNI", { inputMode: "numeric" }],
              ...(features.attendance ? [["birthDate", "Fecha de nacimiento", { type: "date" }]] : []),
              ["guardianName", "Madre, padre o tutor", {}],
              ["phone", "Celular de contacto *", { required: true, type: "tel", minLength: 6 }],
            ].map(([k, label, props]) => (
              <label key={k} className="block">
                <span className="block font-semibold mb-1">{label}</span>
                <input {...props} value={modal.value[k]} onChange={(e) => setModal({ ...modal, value: { ...modal.value, [k]: e.target.value } })} className={field} />
              </label>
            ))}
            <label className="block sm:col-span-2">
              <span className="block font-semibold mb-1">Ficha médica / alergias</span>
              <input maxLength={255} value={modal.value.medicalNotes} onChange={(e) => setModal({ ...modal, value: { ...modal.value, medicalNotes: e.target.value } })} placeholder="Ej: asma, lleva inhalador" className={field} />
              <span className="text-xs text-ink-soft">Lo ven el profe y secretaría al tomar asistencia.</span>
            </label>
          </div>
          <p className="text-ink-soft">Si el DNI es de un socio del club, queda vinculado.</p>
        </Modal>
      )}

      {modal?.type === "pay" && (
        <Modal title={`Cobrar a ${modal.student.full_name}`} onClose={() => setModal(null)} busy={busy} submitLabel="Registrar cobro"
          onSubmit={(e) => submit(e, () => api.post(`/admin/classes/students/${modal.student.id}/payments`, { amount: Number(modal.amount), monthsCovered: Number(modal.months), paymentMethod: modal.method }), "Cobrado")}>
          <label className="block">
            <span className="block font-semibold mb-1">Meses</span>
            <select value={modal.months} onChange={(e) => setModal({ ...modal, months: e.target.value, amount: Number(group.monthly_fee) * Number(e.target.value) })} className={field}>
              {[1, 2, 3, 6].map((n) => <option key={n} value={n}>{n} {n === 1 ? "mes" : "meses"}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="block font-semibold mb-1">Importe</span>
            <input type="number" min="0" value={modal.amount} onChange={(e) => setModal({ ...modal, amount: e.target.value })} className={field} />
          </label>
          <label className="block">
            <span className="block font-semibold mb-1">Medio de pago</span>
            <select value={modal.method} onChange={(e) => setModal({ ...modal, method: e.target.value })} className={field}>
              <option value="efectivo">Efectivo</option>
              <option value="transferencia">Transferencia</option>
              <option value="debito">Débito</option>
              <option value="mercadopago">Mercado Pago</option>
            </select>
          </label>
        </Modal>
      )}
    </div>
  );
}
