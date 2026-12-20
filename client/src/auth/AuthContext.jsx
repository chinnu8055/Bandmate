import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";
import AuthContext from "./AuthContext.js";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("bandmate_user") || "null");
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem("bandmate_token")));
  const navigate = useNavigate();

  const logout = useCallback((redirect = true) => {
    localStorage.removeItem("bandmate_token");
    localStorage.removeItem("bandmate_user");
    setUser(null);
    setLoading(false);
    if (redirect) navigate("/login", { replace: true });
  }, [navigate]);

  useEffect(() => {
    const expire = () => logout();
    window.addEventListener("bandmate:session-expired", expire);
    return () => window.removeEventListener("bandmate:session-expired", expire);
  }, [logout]);

  useEffect(() => {
    if (!localStorage.getItem("bandmate_token")) return;
    let active = true;
    api.get("/users/me")
      .then(({ data }) => {
        if (!active) return;
        setUser(data.user);
        localStorage.setItem("bandmate_user", JSON.stringify(data.user));
      })
      .catch(() => {
        if (active) logout(false);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [logout]);

  const login = useCallback(async (credentials) => {
    const { data } = await api.post("/auth/login", credentials);
    localStorage.setItem("bandmate_token", data.token);
    localStorage.setItem("bandmate_user", JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (details) => {
    const { data } = await api.post("/auth/register", details);
    localStorage.setItem("bandmate_token", data.token);
    localStorage.setItem("bandmate_user", JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }, []);

  const refreshUser = useCallback(async () => {
    const { data } = await api.get("/users/me");
    setUser(data.user);
    localStorage.setItem("bandmate_user", JSON.stringify(data.user));
    return data.user;
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refreshUser }),
    [user, loading, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
