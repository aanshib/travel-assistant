import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api, clearToken, getToken } from "../api.js";
import { go } from "../route.js";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

// Keeps the original token handling: the token lives in localStorage (see api.js),
// /auth/me restores the session, and an "auth-expired" event logs the user out.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) { setChecking(false); return; }
    api.me().then(setUser).catch(() => clearToken()).finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener("auth-expired", onExpired);
    return () => window.removeEventListener("auth-expired", onExpired);
  }, []);

  const value = useMemo(() => ({
    user,
    checking,
    setUser,
    logout() {
      clearToken();
      setUser(null);
      go("/");
    },
  }), [user, checking]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
