import { useEffect, useState } from "react";
import { Bell, LogOut, Send } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";

const HOURS = Array.from({ length: 10 }, (_, i) => 12 + i); // 12:00 to 21:00
const fmtHour = (h) => `${String(h).padStart(2, "0")}:00`;

export default function Settings() {
  const { user, logout } = useAuth();
  const [s, setS] = useState(null);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/api/settings").then(setS).catch((e) => setError(e.message));
  }, []);

  const set = (patch) => { setS({ ...s, ...patch }); setMsg(""); };

  async function save() {
    setBusy("save");
    setError("");
    try {
      await api.put("/api/settings", {
        reminder_enabled: s.reminder_enabled,
        reminder_hour: s.reminder_hour,
        digest_enabled: s.digest_enabled,
      });
      setMsg("Saved.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  }

  async function sendTest() {
    setBusy("test");
    setError("");
    setMsg("");
    try {
      await api.post("/api/settings/test-reminder", {});
      setMsg(`Test email sent to ${user.email}. In development without SMTP, it's printed in the API terminal instead.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  }

  return (
    <>
      <h2 className="mb-5 text-4xl font-medium tracking-tight">Settings</h2>

      <div className="card mb-5 max-w-xl">
        <h3 className="mb-1 flex items-center gap-2 text-lg font-medium"><Bell size={18} /> Reminders</h3>
        <p className="mb-4 text-sm text-muted">
          So days don't slip by unlogged. Emails only go out on weekdays, and never on days you've marked as leave.
        </p>

        {!s && !error && <p className="text-sm text-muted">Loading…</p>}

        {s && (
          <div className="flex flex-col gap-4">
            {!s.email_verified && (
              <p className="rounded-xl bg-sun/60 px-3 py-2 text-sm">
                Verify your email to receive reminders. Use the banner at the top of the app to resend the link.
              </p>
            )}

            <label className="flex items-start gap-3">
              <input
                type="checkbox" className="mt-1 size-4 accent-ink"
                checked={s.reminder_enabled}
                onChange={(e) => set({ reminder_enabled: e.target.checked })}
              />
              <span>
                <b className="block text-sm font-medium">Daily reminder</b>
                <span className="text-sm text-muted">Only if you haven't logged anything that day.</span>
              </span>
            </label>

            <label className="flex items-start gap-3">
              <input
                type="checkbox" className="mt-1 size-4 accent-ink"
                checked={s.digest_enabled}
                onChange={(e) => set({ digest_enabled: e.target.checked })}
              />
              <span>
                <b className="block text-sm font-medium">Friday weekly digest</b>
                <span className="text-sm text-muted">
                  Your week in numbers, wins, and any empty days. Replaces the Friday reminder.
                </span>
              </span>
            </label>

            <label className="field !flex-none">Send at
              <select
                className="input !w-auto"
                value={s.reminder_hour}
                onChange={(e) => set({ reminder_hour: Number(e.target.value) })}
              >
                {HOURS.map((h) => <option key={h} value={h}>{fmtHour(h)}</option>)}
              </select>
              <span className="font-normal">Times are in {s.timezone}.</span>
            </label>

            {error && <p className="text-sm text-danger">{error}</p>}
            {msg && <p className="text-sm">{msg}</p>}

            <div className="flex flex-wrap gap-2">
              <button className="btn btn-dark" onClick={save} disabled={busy === "save"}>
                {busy === "save" ? "Saving…" : "Save"}
              </button>
              <button className="btn" onClick={sendTest} disabled={busy === "test"}>
                <Send size={16} /> {busy === "test" ? "Sending…" : "Send test reminder"}
              </button>
            </div>
          </div>
        )}
        {!s && error && <p className="text-sm text-danger">{error}</p>}
      </div>

      <div className="card max-w-xl">
        <h3 className="mb-1 text-lg font-medium">Account</h3>
        <p className="mb-4 text-sm text-muted">
          Signed in as {user.name} ({user.email}).{" "}
          <Link to="/forgot-password" className="underline">Change password</Link>
        </p>
        <button className="btn" onClick={logout}><LogOut size={16} /> Sign out</button>
      </div>
    </>
  );
}