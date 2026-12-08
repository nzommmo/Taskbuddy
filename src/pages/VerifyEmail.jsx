import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthShell from "../components/AuthShell";

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const { user, verifyEmail, refresh } = useAuth();
  const [state, setState] = useState(token ? "working" : "error");
  const [error, setError] = useState(token ? "" : "This verification link is missing its token.");
  const started = useRef(false); // links work once, so never send the request twice

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    verifyEmail(token)
      .then(() => {
        setState("done");
        refresh(); // clears the banner if you're signed in
      })
      .catch((err) => {
        setError(err.message);
        setState("error");
      });
  }, [token, verifyEmail, refresh]);

  const home = user ? "/" : "/login";
  const homeLabel = user ? "Go to Taskbuddy" : "Sign in";

  if (state === "working") {
    return <AuthShell title="Verifying…" subtitle="Hang on a moment while we confirm your email." />;
  }

  if (state === "done" || (state === "error" && user?.email_verified)) {
    return (
      <AuthShell
        title="Email verified"
        subtitle={state === "done" ? "Thanks, your email address is confirmed." : "Your email address is already verified."}
      >
        <Link to={home} className="btn btn-dark w-full py-3">{homeLabel}</Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Couldn't verify" subtitle={error}>
      <p className="mb-6 text-sm text-muted">
        {user
          ? "Use the Resend email button in the banner at the top of the app to get a fresh link."
          : "Sign in and use the Resend email button to get a fresh link."}
      </p>
      <Link to={home} className="btn btn-dark w-full py-3">{homeLabel}</Link>
    </AuthShell>
  );
}