import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Loader2, ArrowLeft } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { SportPattern } from "../../components/ClubHeader";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const loggedUser = await login(email, password);
      if (loggedUser.roleCode === "superadmin") {
        navigate("/superadmin", { replace: true });
      } else {
        navigate("/admin", { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || "Credenciales inválidas");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="club-panel min-h-screen flex flex-col md:flex-row">
      <section
        className="relative overflow-hidden md:w-1/2 min-h-56 md:min-h-screen text-white flex flex-col justify-between p-8 sm:p-12"
        style={{ background: "#1e6b3a" }}
      >
        <SportPattern type="futbol" />
        <div className="relative flex items-center gap-3">
          <img src="/logo-sport.png" alt="" className="h-10 w-10 object-contain bg-white/90 p-1.5" />
          <span className="font-slab text-2xl">SportCore</span>
        </div>
        <div className="relative max-w-md mt-10 md:mt-0">
          <h1 className="text-4xl sm:text-5xl leading-none">El sistema del club de barrio</h1>
          <p className="mt-4 text-lg opacity-95">Socios, cuotas, turnos, cantina y portería en un solo lugar.</p>
        </div>
        <p className="relative mt-8 md:mt-0 text-sm opacity-80">MB Software</p>
      </section>

      <section className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm">
          <Link to="/promo" className="inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Volver al inicio
          </Link>
          <h2 className="mt-8 text-3xl">Ingresar al panel</h2>
          <p className="mt-1 text-ink-soft">Comisión directiva, secretaría, tesorería y cantina.</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <p role="alert" className="border-2 border-red-300 bg-red-50 text-red-900 p-3 text-sm">
                {error}
              </p>
            )}
            <label className="block">
              <span className="block font-semibold mb-1">Email</span>
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-paper-dash bg-paper-card px-3.5 py-3"
              />
            </label>
            <label className="block">
              <span className="block font-semibold mb-1">Contraseña</span>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-paper-dash bg-paper-card px-3.5 py-3"
              />
            </label>
            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-12 inline-flex items-center justify-center gap-2 bg-ink text-paper font-bold disabled:opacity-60 cursor-pointer"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Ingresando…" : "Ingresar"}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
