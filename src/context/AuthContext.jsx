import { createContext, useContext, useEffect, useState } from "react";
import { api, getToken, setToken } from "../lib/api";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!getToken());

  // restore the session on page load
  useEffect(() => {
    if (!getToken()) return;
    api
      .get("/api/auth/me")
      .then((r) => setUser(r.user))
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);

  // api.js fires this when the server rejects the token
  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener("auth:logout", onLogout);
    return () => window.removeEventListener("auth:logout", onLogout);
  }, []);

  const start = ({ token, user }) => {
    setToken(token);
    setUser(user);
  };

  const value = {
    user,
    loading,

    // re-read the signed-in user (e.g. after verifying the email)
    refresh: () =>
      getToken()
        ? api.get("/api/auth/me").then((r) => setUser(r.user)).catch(() => {})
        : Promise.resolve(),

    login: async (email, password) => start(await api.post("/api/auth/login", { email, password })),
    register: async (name, email, password) =>
      start(await api.post("/api/auth/register", { name, email, password })),
    googleLogin: async (credential) => start(await api.post("/api/auth/google", { credential })),
    logout: () => {
      setToken(null);
      setUser(null);
    },

    forgotPassword: (email) => api.post("/api/auth/forgot-password", { email }),
    // a successful reset signs the user straight in
    resetPassword: async (token, password) =>
      start(await api.post("/api/auth/reset-password", { token, password })),
    verifyEmail: (token) => api.post("/api/auth/verify-email", { token }),
    resendVerification: () => api.post("/api/auth/resend-verification", {}),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}