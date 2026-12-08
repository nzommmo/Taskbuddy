import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { useAuth } from "../context/AuthContext";
import AuthShell from "../components/AuthShell";

const googleEnabled = !!import.meta.env.VITE_GOOGLE_CLIENT_ID;

export default function Auth() {
  const { user, login, register, googleLogin } = useAuth();
  const location = useLocation();
  const [mode, setMode] = useState("login"); // login | register
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={location.state?.from || "/"} replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const isRegister = mode === "register";

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (isRegister) await register(form.name, form.email, form.password);
      else await login(form.email, form.password);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  async function onGoogle(res) {
    setError("");
    try {
      await googleLogin(res.credential);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AuthShell
      title={isRegister ? "Create your account" : "Welcome back"}
      subtitle={isRegister ? "Start tracking your work in a minute." : "Sign in to continue to Taskbuddy."}
    >
      {googleEnabled && (
        <>
          <div className="flex justify-center">
            <GoogleLogin
              onSuccess={onGoogle}
              onError={() => setError("Google sign-in failed. Please try again.")}
              theme="outline"
              shape="pill"
              size="large"
              text="continue_with"
              width="340"
            />
          </div>
          <div className="my-5 flex items-center gap-3 text-xs text-muted">
            <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
          </div>
        </>
      )}

      <form onSubmit={submit} className="flex flex-col gap-3">
        {isRegister && (
          <label className="field">Name
            <input className="input" value={form.name} onChange={set("name")} autoComplete="name" required />
          </label>
        )}
        <label className="field">Email
          <input type="email" className="input" value={form.email} onChange={set("email")} autoComplete="email" required />
        </label>
        <label className="field">
          <span className="flex items-center justify-between">
            Password
            {!isRegister && (
              <Link to="/forgot-password" className="font-normal underline">
                Forgot password?
              </Link>
            )}
          </span>
          <input
            type="password"
            className="input"
            value={form.password}
            onChange={set("password")}
            minLength={isRegister ? 8 : undefined}
            autoComplete={isRegister ? "new-password" : "current-password"}
            required
          />
          {isRegister && <span className="font-normal">At least 8 characters</span>}
        </label>

        {error && <p className="text-sm text-danger">{error}</p>}

        <button className="btn btn-dark mt-1 py-3" disabled={busy}>
          {busy ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-muted">
        {isRegister ? "Already have an account?" : "New to Taskbuddy?"}{" "}
        <button
          className="cursor-pointer font-medium text-ink underline"
          onClick={() => { setMode(isRegister ? "login" : "register"); setError(""); }}
        >
          {isRegister ? "Sign in" : "Create an account"}
        </button>
      </p>
    </AuthShell>
  );
}