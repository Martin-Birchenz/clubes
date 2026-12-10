import { createContext, useContext, useEffect, useState } from "react";
import api from "../config/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("cd_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    const { token, user: loggedUser } = data.data;

    localStorage.setItem("cd_token", token);
    localStorage.setItem("cd_user", JSON.stringify(loggedUser));
    setUser(loggedUser);
    return loggedUser;
  };

  const logout = () => {
    localStorage.removeItem("cd_token");
    localStorage.removeItem("cd_user");
    sessionStorage.removeItem("cd_impersonate_tenant_id");
    setUser(null);
  };

  // Acepta un código o una lista (basta con tener uno). Debe coincidir con
  // requireModule() del backend.
  const hasModule = (moduleCode) => {
    if (!user) return false;
    if (["superadmin", "club_admin"].includes(user.roleCode)) return true;
    const modules = user.permissions?.modules || [];
    if (modules.includes("all")) return true;
    const required = Array.isArray(moduleCode) ? moduleCode : [moduleCode];
    return required.some((code) => code !== "all" && modules.includes(code));
  };

  // Si la API invalida la sesión (usuario desactivado, token vencido) se
  // cierra también en la interfaz en vez de dejar pantallas rotas.
  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener("cd:session-expired", onExpired);
    return () => window.removeEventListener("cd:session-expired", onExpired);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated: Boolean(user), login, logout, hasModule }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
