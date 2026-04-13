import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, getStoredToken, setAuthHeader, setStoredToken, refreshAccessToken } from "../api/client.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessTokenState] = useState(() => getStoredToken());
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const t = getStoredToken();
    if (t) {
      setAuthHeader(t);
    }
  }, []);

  const bootstrap = useCallback(async () => {
    setError(null);
    const t = getStoredToken();
    if (!t) {
      setUser(null);
      setReady(true);
      return;
    }
    setAuthHeader(t);
    try {
      const { data } = await api.get("/api/auth/me");
      setUser(data.user);
      setAccessTokenState(t);
    } catch {
      try {
        await refreshAccessToken();
        const { data } = await api.get("/api/auth/me");
        setUser(data.user);
        setAccessTokenState(getStoredToken());
      } catch {
        setStoredToken(null);
        setAuthHeader(null);
        setUser(null);
        setAccessTokenState(null);
      }
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const login = async (email, password) => {
    setError(null);
    const { data } = await api.post("/api/auth/login", { email, password });
    setStoredToken(data.accessToken);
    setAuthHeader(data.accessToken);
    setUser(data.user);
    setAccessTokenState(data.accessToken);
    return data.user;
  };

  const signup = async (name, email, password) => {
    setError(null);
    const { data } = await api.post("/api/auth/signup", { name, email, password });
    setStoredToken(data.accessToken);
    setAuthHeader(data.accessToken);
    setUser(data.user);
    setAccessTokenState(data.accessToken);
    return data.user;
  };

  const logout = async () => {
    try {
      await api.post("/api/auth/logout");
    } catch {
      /* still clear local */
    }
    setStoredToken(null);
    setAuthHeader(null);
    setUser(null);
    setAccessTokenState(null);
  };

  const value = useMemo(
    () => ({
      user,
      accessToken,
      ready,
      error,
      setError,
      login,
      signup,
      logout,
      refreshUser: bootstrap,
    }),
    [user, accessToken, ready, error, bootstrap]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
