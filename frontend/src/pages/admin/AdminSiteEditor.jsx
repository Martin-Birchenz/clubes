import { useEffect, useState } from "react";
import { Save, Upload, Plus, Trash2, Loader2 } from "lucide-react";
import api from "../../config/api";
import { notify } from "../../lib/notify";
import { apiError } from "../../lib/format";
import { HEADER_PATTERNS } from "../../lib/clubTheme";
import MercadoPagoCard from "../../components/MercadoPagoCard";

const EMPTY_FORM = {
  logoUrl: "",
  primaryColor: "#111827",
  secondaryColor: "#DC2626",
  headerPattern: "liso",
  heroBannerUrl: "",
  heroSubtitle: "",
  foundedYear: "",
  historyTitle: "",
  historyText: "",
  historyImageUrl: "",
  address: "",
  bankAlias: "",
  bankCbu: "",
  bankHolderName: "",
  whatsappSecretary: "",
  instagramUrl: "",
  facebookUrl: "",
};

export default function AdminSiteEditor() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [loadingSite, setLoadingSite] = useState(true);
  const [patternEnabled, setPatternEnabled] = useState(false);
  const [faqs, setFaqs] = useState([]);
  const [newFaq, setNewFaq] = useState({ question: "", answer: "" });
  const [uploadingField, setUploadingField] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadFaqs = () =>
    api
      .get("/admin/faqs")
      .then(({ data }) => setFaqs(data.data || []))
      .catch((err) => notify.error(apiError(err, "No se pudieron cargar las FAQs")));

  useEffect(() => {
    // Precarga el contenido actual: antes el formulario arrancaba vacío y al
    // guardar se borraba lo que ya estaba publicado.
    api
      .get("/admin/site")
      .then(({ data }) => {
        const content = data.data?.content || {};
        const next = { ...EMPTY_FORM };
        for (const key of Object.keys(EMPTY_FORM)) {
          if (content[key] !== null && content[key] !== undefined) {
            next[key] = String(content[key]);
          }
        }
        setForm(next);
        setPatternEnabled(Boolean(data.data?.features?.headerPattern));
      })
      .catch((err) => notify.error(apiError(err, "No se pudo cargar el sitio")))
      .finally(() => setLoadingSite(false));
    loadFaqs();
  }, []);

  const set = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleImageUpload = async (e, fieldName) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      notify.error("La imagen supera los 5 MB");
      return;
    }

    const formData = new FormData();
    formData.append("image", file);

    setUploadingField(fieldName);
    try {
      const { data } = await api.post("/admin/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      if (data.url) {
        setForm((prev) => ({ ...prev, [fieldName]: data.url }));
        notify.info("Imagen subida. Guardá los cambios para publicarla.");
      }
    } catch (err) {
      notify.error(apiError(err, "Error al subir la imagen"));
    } finally {
      setUploadingField(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put("/admin/site-content", form);
      notify.success("Cambios guardados. Recargá la página para ver los colores nuevos en el panel.");
    } catch (err) {
      notify.error(apiError(err, "Error al guardar cambios"));
    } finally {
      setSaving(false);
    }
  };

  const handleAddFaq = async (e) => {
    e.preventDefault();
    if (!newFaq.question.trim() || !newFaq.answer.trim()) return;
    try {
      await api.post("/admin/faqs", newFaq);
      setNewFaq({ question: "", answer: "" });
      loadFaqs();
    } catch (err) {
      notify.error(apiError(err, "Error al agregar pregunta frecuente"));
    }
  };

  const handleDeleteFaq = async (id) => {
    if (!window.confirm("¿Eliminar esta pregunta del sitio?")) return;
    try {
      await api.delete(`/admin/faqs/${id}`);
      loadFaqs();
    } catch (err) {
      notify.error(apiError(err, "Error al eliminar FAQ"));
    }
  };

  const imageField = (field, title, hint, alt) => (
    <div className="border rounded-md p-3.5 bg-paper flex items-center justify-between gap-4">
      <div>
        <p className="font-semibold">{title}</p>
        <p className="text-xs text-slate-500">{hint}</p>
      </div>
      <div className="flex items-center gap-3">
        {form[field] && (
          <img
            src={form[field]}
            alt={alt}
            className="h-12 w-20 object-contain rounded border bg-paper-card"
          />
        )}
        <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-paper-card border rounded-lg text-xs font-semibold cursor-pointer hover:bg-paper">
          <Upload className="h-3.5 w-3.5" />
          {uploadingField === field ? "Subiendo..." : "Subir"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(e) => handleImageUpload(e, field)}
            className="hidden"
          />
        </label>
      </div>
    </div>
  );

  if (loadingSite) {
    return (
      <p className="flex items-center gap-2 text-sm text-slate-500 py-8">
        <Loader2 className="h-4 w-4 animate-spin" /> Cargando contenido del sitio...
      </p>
    );
  }

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h2 className="text-2xl font-bold">
          Personalización del Portal Público
        </h2>
        <p className="text-sm text-slate-500">
          Subí fotos en la nube, editá la historia institucional y administrá
          las preguntas frecuentes
        </p>
      </div>

      {/* Formulario Principal + Subida Cloudinary */}
      <form
        onSubmit={handleSubmit}
        className="bg-paper-card p-6 rounded-md border border-paper-line space-y-4 text-sm"
      >
        <div className="space-y-3">
          <h3 className="font-bold text-xs uppercase text-slate-500">
            Identidad visual
          </h3>
          {imageField("logoUrl", "Escudo / Logo", "PNG con fondo transparente, ideal cuadrado", "Escudo del club")}
          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="block font-medium mb-1">Color principal</span>
              <span className="flex items-center gap-2">
                <input type="color" value={form.primaryColor} onChange={set("primaryColor")} className="h-9 w-12 rounded border cursor-pointer" />
                <code className="text-xs text-slate-600">{form.primaryColor}</code>
              </span>
            </label>
            <label className="block">
              <span className="block font-medium mb-1">Color secundario</span>
              <span className="flex items-center gap-2">
                <input type="color" value={form.secondaryColor} onChange={set("secondaryColor")} className="h-9 w-12 rounded border cursor-pointer" />
                <code className="text-xs text-slate-600">{form.secondaryColor}</code>
              </span>
            </label>
          </div>
          <label className="block">
            <span className="block font-medium mb-1">Fondo del encabezado</span>
            <select
              value={form.headerPattern}
              onChange={set("headerPattern")}
              disabled={!patternEnabled}
              className="w-full border rounded-md px-3 py-2 disabled:opacity-60"
            >
              {Object.entries(HEADER_PATTERNS).map(([id, p]) => (
                <option key={id} value={id}>
                  {p.label}
                </option>
              ))}
            </select>
            <span className="text-xs text-ink-soft">
              {patternEnabled
                ? "Elegí el deporte principal del club: se dibuja su cancha en los encabezados."
                : "Disponible cuando se aplique la actualización de base de datos 002."}
            </span>
          </label>
        </div>

        <div className="pt-2 border-t" />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-medium mb-1">Año de Fundación</label>
            <input
              type="number"
              placeholder="Ej: 1944"
              value={form.foundedYear}
              onChange={(e) =>
                setForm({ ...form, foundedYear: e.target.value })
              }
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">
              Dirección de la Sede
            </label>
            <input
              placeholder="Ej: Mihura y Fritz Gerald"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>
        </div>

        <div>
          <label className="block font-medium mb-1">
            Subtítulo de Portada (Hero)
          </label>
          <input
            placeholder="Frase principal debajo del nombre del club"
            value={form.heroSubtitle}
            onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
            className="w-full border rounded-lg px-3 py-2"
          />
        </div>

        {imageField("heroBannerUrl", "Imagen de portada", "Foto horizontal, se recorta a 1400 px", "Portada")}

        <div className="pt-2 border-t space-y-3">
          <h3 className="font-bold text-xs uppercase text-slate-500">
            Sección Historia
          </h3>
          <input
            placeholder="Título (ej: Nuestras Raíces desde 1944)"
            value={form.historyTitle}
            onChange={(e) => setForm({ ...form, historyTitle: e.target.value })}
            className="w-full border rounded-lg px-3 py-2"
          />
          <textarea
            rows="4"
            placeholder="Relato histórico del club..."
            value={form.historyText}
            onChange={(e) => setForm({ ...form, historyText: e.target.value })}
            className="w-full border rounded-lg px-3 py-2"
          />

          {imageField("historyImageUrl", "Foto histórica", "Ideal foto antigua del club o estadio", "Foto histórica")}
        </div>

        <div className="pt-2 border-t grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-medium mb-1">
              Alias Bancario para Cuotas
            </label>
            <input
              placeholder="Ej: CLUB.DEPOR.NOGOYA"
              value={form.bankAlias}
              onChange={(e) => setForm({ ...form, bankAlias: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">
              WhatsApp Secretaría
            </label>
            <input
              placeholder="5493435000000"
              value={form.whatsappSecretary}
              onChange={(e) =>
                setForm({ ...form, whatsappSecretary: e.target.value })
              }
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="block font-medium mb-1">CBU / CVU</span>
            <input value={form.bankCbu} onChange={set("bankCbu")} inputMode="numeric" className="w-full border rounded-lg px-3 py-2" />
          </label>
          <label className="block">
            <span className="block font-medium mb-1">Titular de la cuenta</span>
            <input value={form.bankHolderName} onChange={set("bankHolderName")} className="w-full border rounded-lg px-3 py-2" />
          </label>
          <label className="block">
            <span className="block font-medium mb-1">Instagram</span>
            <input type="url" placeholder="https://instagram.com/tuclub" value={form.instagramUrl} onChange={set("instagramUrl")} className="w-full border rounded-lg px-3 py-2" />
          </label>
          <label className="block">
            <span className="block font-medium mb-1">Facebook</span>
            <input type="url" placeholder="https://facebook.com/tuclub" value={form.facebookUrl} onChange={set("facebookUrl")} className="w-full border rounded-lg px-3 py-2" />
          </label>
        </div>

        <div className="flex justify-end pt-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 bg-ink text-paper px-5 py-2.5 rounded-md font-semibold hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            {saving ? "Guardando..." : "Guardar Cambios del Sitio"}
          </button>
        </div>
      </form>

      <MercadoPagoCard />

      {/* Gestor de Preguntas Frecuentes (FAQs) */}
      <div className="bg-paper-card p-6 rounded-md border border-paper-line space-y-4 text-sm">
        <h3 className="text-lg font-bold">Preguntas Frecuentes (FAQs)</h3>

        <form onSubmit={handleAddFaq} className="space-y-2.5 border-b pb-4">
          <input
            required
            placeholder="Pregunta (ej: ¿Cómo me hago socio del club?)"
            value={newFaq.question}
            onChange={(e) => setNewFaq({ ...newFaq, question: e.target.value })}
            className="w-full border rounded-lg px-3 py-2"
          />
          <textarea
            required
            rows="2"
            placeholder="Respuesta clara para el socio..."
            value={newFaq.answer}
            onChange={(e) => setNewFaq({ ...newFaq, answer: e.target.value })}
            className="w-full border rounded-lg px-3 py-2"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 bg-ink text-paper px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Agregar Pregunta
          </button>
        </form>

        <div className="divide-y">
          {faqs.map((f) => (
            <div
              key={f.id}
              className="py-3 flex items-start justify-between gap-3"
            >
              <div>
                <p className="font-bold">{f.question}</p>
                <p className="text-xs text-slate-600 mt-0.5">{f.answer}</p>
              </div>
              <button
                onClick={() => handleDeleteFaq(f.id)}
                className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
