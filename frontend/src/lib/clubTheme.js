// Calcula los colores del panel a partir de los colores del club, asegurando
// que el texto sobre el color del club sea legible.
function luminance(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

export function pickClubColors(primary, secondary) {
  const candidates = [primary, secondary].filter((c) => luminance(c) !== null);
  // Un color casi blanco no sirve como color de marca sobre papel crema
  const club = candidates.find((c) => luminance(c) < 0.6) || "#a3122a";
  const lum = luminance(club);
  const ink = contrast(lum, 1) >= 4.5 ? "#ffffff" : "#2b2118";
  return { club, ink };
}

export function applyClubTheme({ primary, secondary } = {}) {
  const { club, ink } = pickClubColors(primary, secondary);
  const root = document.documentElement;
  root.style.setProperty("--club", club);
  root.style.setProperty("--club-ink", ink);
  return { club, ink };
}

export const HEADER_PATTERNS = {
  futbol: { label: "Cancha de fútbol", bg: "#1e6b3a" },
  padel: { label: "Cancha de pádel", bg: "#1d4f91" },
  basquet: { label: "Cancha de básquet", bg: "#9a5220" },
  pileta: { label: "Pileta", bg: "#1a6c9c" },
  liso: { label: "Liso (color del club)", bg: null },
};

export function initials(name = "") {
  const words = name
    .replace(/\b(club|atlético|atletico|deportivo|social|de|del|la|el|y)\b/gi, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  // "Club Ferro" -> "CF"; "Atlético Nogoyá Juniors" -> "NJ"
  const base = words.length >= 2 ? words : name.trim().split(/\s+/);
  return base
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");
}
