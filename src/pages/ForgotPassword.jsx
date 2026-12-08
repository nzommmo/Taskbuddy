import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthShell from "../components/AuthShell";

export default function ForgotPassword() {
  const { forgotPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await forgotPassword(email);
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <AuthShell title="Check your email" subtitle={`If an account exists for ${email}, we've sent a link to reset your password.`}>
        <p className="mb-6 text-sm text-muted">
          The link works for one hour. If nothing arrives in a few minutes, check your spam folder or try again.
        </p>
        <div className="flex flex-col gap-2">
          <button className="btn" onClick={() => setSent(false)}>Use a different email</button>
          <Link to="/login" className="btn btn-dark">Back to sign in</Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Forgot your password?" subtitle="Enter your email and we'll send you a link to choose a new one.">
      <form onSubmit={submit} className="flex flex-col gap-3">
        <label className="field">Email
          <input
            type="email"
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </label>

        {error && <p className="text-sm text-danger">{error}</p>}

        <button className="btn btn-dark mt-1 py-3" disabled={busy}>
          {busy ? "Sending…" : "Send reset link"}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-muted">
        <Link to="/login" className="font-medium text-ink underline">Back to sign in</Link>
      </p>
    </AuthShell>
  );
}