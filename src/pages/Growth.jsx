import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Info, Minus, Sparkles, TrendingDown, TrendingUp } from "lucide-react";
import { api, qs } from "../lib/api";
import { fmtDate, todayISO } from "../lib/dates";

const VERDICT_BG = {
  progressing: "bg-mint",
  steady: "bg-sky",
  plateau: "bg-sun",
  slowing: "bg-blush",
  declining: "bg-blush",
  unclear: "bg-sand",
  not_enough_data: "bg-sand",
};

const DIR = {
  up: { Icon: TrendingUp, cls: "bg-mint text-ink" },
  down: { Icon: TrendingDown, cls: "bg-blush text-ink" },
  flat: { Icon: Minus, cls: "bg-cream text-muted" },
};

const monthLabel = (m) =>
  new Date(`${m}-01T00:00:00`).toLocaleDateString(undefined, { month: "short" });

function Signal({ s }) {
  const { Icon, cls } = DIR[s.dir] || DIR.flat;
  const change =
    s.pct == null ? (s.dir === "up" ? "new" : "no change") : `${s.pct > 0 ? "+" : ""}${s.pct}${s.kind === "rate" ? " pts" : "%"}`;
  return (
    <div className="flex items-center gap-3 border-b border-ink/10 py-3 last:border-0">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{s.label}</p>
        <p className="text-xs text-muted">{s.prev_text} before → {s.cur_text} now</p>
      </div>
      <span className={`chip gap-1 ${cls}`}>
        <Icon size={13} /> {change}
      </span>
    </div>
  );
}

export default function Growth() {
  const [d, setD] = useState(null);
  const [error, setError] = useState("");
  const [details, setDetails] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [narrError, setNarrError] = useState("");

  useEffect(() => {
    api.get("/api/insights" + qs({ today: todayISO() })).then(setD).catch((e) => setError(e.message));
  }, []);

  async function generate() {
    setBusy(true);
    setNarrError("");
    try {
      setResult(await api.post("/api/insights/narrative", { today: todayISO(), include_details: details }));
    } catch (err) {
      setNarrError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (error) return <p className="text-sm text-danger">{error}</p>;
  if (!d) return <p className="text-sm text-muted">Loading…</p>;

  const maxTasks = Math.max(1, ...d.months.map((m) => m.tasks));
  const active = d.orgs.filter((o) => o.status !== "left");
  const left = d.orgs.filter((o) => o.status === "left");
  const n = result?.narrative;

  return (
    <>
      <h2 className="mb-1 text-4xl font-medium tracking-tight">Growth</h2>
      <p className="mb-5 text-sm text-muted">
        Compares your last 90 days ({fmtDate(d.recent.from)} to {fmtDate(d.recent.to)}) with the 90 days before. Based
        only on what you've logged.
      </p>

      {/* verdict */}
      <div className={`mb-5 rounded-[1.25rem] p-5 ${VERDICT_BG[d.verdict.key] || "bg-sand"}`}>
        <span className="text-xs font-medium uppercase tracking-wide opacity-70">Your trajectory</span>
        <h3 className="text-3xl font-medium">{d.verdict.label}</h3>
        <p className="mt-1 max-w-2xl text-sm">{d.verdict.message}</p>
        {d.enough && d.logging.gap && d.verdict.key !== "unclear" && (
          <p className="mt-3 flex items-start gap-2 text-sm">
            <Info size={16} className="mt-0.5 shrink-0" />
            You logged on fewer working days than before, so some changes may reflect missing entries.{" "}
            <Link to="/" className="underline">Fill in missing days</Link>
          </p>
        )}
      </div>

      {/* signals */}
      <h3 className="mb-3 text-lg font-medium">What changed</h3>
      <div className="card mb-5">
        {d.signals.map((s) => <Signal key={s.key} s={s} />)}
        <div className="flex items-center gap-3 pt-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">Working days you logged</p>
            <p className="text-xs text-muted">
              {Math.round(d.logging.prev * 100)}% before → {Math.round(d.logging.recent * 100)}% now. Leave days are
              excluded. Low coverage makes every comparison less reliable.
            </p>
          </div>
        </div>
      </div>

      {/* months */}
      <h3 className="mb-3 text-lg font-medium">Tasks per month</h3>
      <div className="card mb-5">
        <div className="flex items-end gap-1.5">
          {d.months.map((m) => (
            <div key={m.month} title={`${m.month}: ${m.tasks} tasks on ${m.days} days`} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
              <span className="text-[11px] text-muted">{m.tasks || ""}</span>
              <div className="flex h-32 w-full flex-col justify-end overflow-hidden rounded-xl bg-cream">
                <div className="w-full bg-ink" style={{ height: `${(m.tasks / maxTasks) * 100}%` }} />
              </div>
              <span className="text-xs text-muted">{monthLabel(m.month)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* written summary */}
      <h3 className="mb-3 text-lg font-medium">In words</h3>
      <div className="card mb-5">
        {!n && (
          <>
            <p className="mb-3 text-sm text-muted">
              Get a plain-language read of these numbers, with strengths, things to watch and next steps. It explains
              the figures above and can't change them.
            </p>
            <label className="mb-3 flex items-start gap-3 text-sm">
              <input type="checkbox" className="mt-1 size-4 accent-ink" checked={details} onChange={(e) => setDetails(e.target.checked)} />
              <span>
                Include my task titles and outcomes for a richer summary
                <span className="block text-xs text-muted">
                  Off by default. When on, they're sent to the AI provider. When off, only totals and trends are.
                </span>
              </span>
            </label>
            {narrError && <p className="mb-3 text-sm text-danger">{narrError}</p>}
            <button className="btn btn-dark" onClick={generate} disabled={busy}>
              <Sparkles size={16} /> {busy ? "Writing…" : "Write my summary"}
            </button>
          </>
        )}

        {n && (
          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <strong className="text-lg font-semibold">{n.headline}</strong>
              <span className="chip bg-cream text-muted">{result.source === "ai" ? "Written by AI" : "Built-in summary"}</span>
            </div>
            <p className="mb-4 text-sm">{n.summary}</p>
            {result.note && <p className="mb-4 rounded-xl bg-sun/60 px-3 py-2 text-sm">{result.note}</p>}

            {[
              ["Strengths", n.strengths],
              ["Worth watching", n.watchouts],
              ["Next steps", n.next_steps],
            ].map(([title, items]) =>
              items?.length ? (
                <div key={title} className="mb-3">
                  <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">{title}</p>
                  <ul className="flex flex-col gap-1.5 text-sm">
                    {items.map((t) => <li key={t}>• {t}</li>)}
                  </ul>
                </div>
              ) : null
            )}
            <button className="btn mt-1" onClick={() => setResult(null)}>Start over</button>
          </div>
        )}
      </div>

      {/* organizations */}
      <h3 className="mb-3 text-lg font-medium">Organizations</h3>
      <div className="grid gap-3 md:grid-cols-2">
        {[...active, ...left].map((o) => (
          <div key={o.id} className={`card ${o.status === "left" ? "opacity-70" : ""}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <i className="size-3 rounded-full" style={{ background: o.color }} />
                <strong className="font-semibold">{o.name}</strong>
              </div>
              {o.status === "left" && <span className="chip bg-cream text-muted">Left</span>}
              {o.status === "dormant" && <span className="chip bg-sun text-ink">Quiet 30+ days</span>}
            </div>
            <p className="mt-1 text-xs text-muted">
              {o.tasks} task{o.tasks !== 1 && "s"} logged · {o.recent_tasks} in the last 90 days
              {o.last_task && ` · last on ${fmtDate(o.last_task)}`}
            </p>
            {o.status === "dormant" && (
              <p className="mt-2 text-xs">
                Nothing logged lately. If you've left, <Link to="/organizations" className="underline">mark it as left</Link>.
              </p>
            )}
          </div>
        ))}
        {d.orgs.length === 0 && <p className="text-sm text-muted">No organizations yet.</p>}
      </div>
    </>
  );
}