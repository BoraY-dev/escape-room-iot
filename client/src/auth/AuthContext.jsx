// Přihlášený uživatel a jeho JWT (user/login). Drží se v sessionStorage – po zavření karty zmizí.
//
//   const { user, profile, isOperator, login, logout } = useAuth();
import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { api, configureApi } from "../api/client.js";

const STORAGE_KEY = "escape-room-iot.auth";
const AuthContext = createContext(null);

function loadStored() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
    if (!stored?.token) return null;
    // JWT obsahuje exp (sekundy); vypršelý token rovnou zahodit
    const { exp } = JSON.parse(atob(stored.token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return exp * 1000 > Date.now() ? stored : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(loadStored); // { token, user: { id, venueId, email, name, role } }

  const logout = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY);
    setAuth(null);
  }, []);

  const login = useCallback(async (email, password) => {
    const { token, user } = await api.post("user/login", { email, password });
    const next = { token, user };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setAuth(next);
    return user;
  }, []);

  // API klient bere token odsud a při 401 uživatele odhlásí. Napojení při vykreslení (ne v useEffect):
  // efekty dětí běží dřív než efekt rodiče, takže první dotaz obrazovky by jinak odešel bez tokenu.
  const authRef = useRef(auth);
  authRef.current = auth;
  configureApi({ tokenProvider: () => authRef.current?.token ?? null, unauthorizedHandler: logout });

  const value = useMemo(() => {
    const role = auth?.user?.role;
    return {
      token: auth?.token ?? null,
      user: auth?.user ?? null,
      // profil podle Application Profiles: operator → Operators, gameMaster → GameMasters
      profile: role === "operator" ? "Operators" : role === "gameMaster" ? "GameMasters" : null,
      isOperator: role === "operator",
      login,
      logout,
    };
  }, [auth, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth musí být uvnitř <AuthProvider>");
  return ctx;
}
