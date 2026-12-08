import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthShell from "../components/AuthShell";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const { resetPassword } = useAuth();
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!token) {
    return (
      <AuthShell title="Link not valid" subtitle="This password reset link is missing its token.">
        <Link to="/forgot-password" className="btn btn-dark w-full py-3">Request a new link</Link>
      </AuthShell>
    );
  }

  async function submit(e) {
    e.preventDefault();
    if (password !== confirm) {
      setError("The two passwords don't match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await resetPassword(token, password); // signs you in on success
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Choose a new password" subtitle="You'll be signed in once it's saved. Other devices will be signed out.">
      <form onSubmit={submit} className="flex flex-col gap-3">
        <label className="field">New password
          <input
            type="password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            autoComplete="new-password"
            required
          />
          <span className="font-normal">At least 8 characters</span>
        </label>
        <label className="field">Confirm password
          <input
            type="password"
            className="input"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            minLength={8}
            autoComplete="new-password"
            required
          />
        </label>

        {error && (
          <p className="text-sm text-danger">
            {error}{" "}
            {/invalid|expired/i.test(error) && (
              <Link to="/forgot-password" className="underline">Request a new link</Link>
            )}
          </p>
        )}

        <button className="btn btn-dark mt-1 py-3" disabled={busy}>
          {busy ? "Saving…" : "Save new password"}
        </button>
      </form>
    </AuthShell>
  );
}