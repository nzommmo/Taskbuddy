import { useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function VerifyBanner() {
  const { user, resendVerification } = useAuth();
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error
  const [error, setError] = useState("");

  if (!user || user.email_verified) return null;

  async function resend() {
    setStatus("sending");
    setError("");
    try {
      await resendVerification();
      setStatus("sent");
    } catch (err) {
      setError(err.message);
      setStatus("error");
    }
  }

  return (
    <div className="no-print mb-5 flex flex-wrap items-center gap-3 rounded-2xl bg-sun/60 px-4 py-3 text-sm">
      <span className="min-w-0 flex-1">
        {status === "sent" ? (
          <>Verification email sent to <b>{user.email}</b>. Check your inbox (and spam).</>
        ) : (
          <>Please verify your email. We sent a link to <b>{user.email}</b>.</>
        )}
        {status === "error" && <span className="ml-2 text-danger">{error}</span>}
      </span>
      {status !== "sent" && (
        <button className="btn" onClick={resend} disabled={status === "sending"}>
          {status === "sending" ? "Sending…" : "Resend email"}
        </button>
      )}
    </div>
  );
}