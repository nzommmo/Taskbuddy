import { useEffect, useState } from "react";
import { Plus, Target, X } from "lucide-react";
import { api, qs } from "../lib/api";
import { todayISO } from "../lib/dates";

const METRICS = [
  { value: "hours", label: "Hours logged" },
  { value: "tasks", label: "Tasks logged" },
  { value: "skill", label: "Hours on a skill" },
  { value: "impact", label: "Impact (e.g. registrations)" },
];
const PERIODS = ["week", "month", "quarter", "year"];
const empty = { org_id: "", metric: "hours", skill: "", impact_unit: "", target: "", period: "month" };
const round = (n) => Math.round(n * 100) / 100;

function label(g, orgs) {
  const t = round(g.target);
  const what =
    g.metric === "hours" ? `Log ${t} hours`
    : g.metric === "tasks" ? `Log ${t} tasks`
    : g.metric === "skill" ? `${t} hours on ${g.skill}`
    : `${t} ${g.impact_unit}`;
  const org = g.org_id ? orgs.find((o) => o.id === g.org_id)?.name : null;
  return `${what} this ${g.period}${org ? ` · ${org}` : ""}`;
}

export default function GoalsPanel({ orgs }) {
  const [goals, setGoals] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [skills, setSkills] = useState([]);
  const [error, setError] = useState("");

  const load = () =>
    api.get("/api/goals" + qs({ today: todayISO() })).then(setGoals).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (open) api.get("/api/skills").then((s) => setSkills(s.map((x) => x.skill))).catch(() => {});
  }, [open]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/api/goals", {
        ...form,
        org_id: form.org_id ? Number(form.org_id) : null,
        target: Number(form.target),
      });
      setForm(empty);
      setOpen(false);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(g) {
    if (!window.confirm("Remove this goal?")) return;
    await api.del(`/api/goals/${g.id}`);
    load();
  }

  // Goals are optional: with none set, only a quiet button shows
  if (!open && goals.length === 0) {
    return (
      <button className="btn mb-5" onClick={() => setOpen(true)}>
        <Target size={16} /> Set a goal (optional)
      </button>
    );
  }

  return (
    <div className="mb-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-lg font-medium">Goals</h3>
        {!open && (
          <button className="btn" onClick={() => setOpen(true)}>
            <Plus size={16} /> Add goal
          </button>
        )}
      </div>

      {error && <p className="mb-3 text-sm text-danger">{error}</p>}

      {open && (
        <form onSubmit={save} className="card mb-3 flex flex-col gap-3">
          <div className="flex flex-wrap gap-3">
            <label className="field">Measure
              <select className="input" value={form.metric} onChange={set("metric")}>
                {METRICS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </label>
            {form.metric === "skill" && (
              <label className="field">Skill
                <input list="goal-skills" className="input" value={form.skill} onChange={set("skill")} required />
                <datalist id="goal-skills">{skills.map((s) => <option key={s} value={s} />)}</datalist>
              </label>
            )}
            {form.metric === "impact" && (
              <label className="field">Unit
                <input className="input" value={form.impact_unit} onChange={set("impact_unit")} placeholder="registrations" required />
              </label>
            )}
            <label className="field">Target
              <input type="number" min="0" step="any" className="input" value={form.target} onChange={set("target")} required />
            </label>
            <label className="field">Per
              <select className="input" value={form.period} onChange={set("period")}>
                {PERIODS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </label>
            <label className="field">Organization
              <select className="input" value={form.org_id} onChange={set("org_id")}>
                <option value="">All organizations</option>
                {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </label>
          </div>
          <div className="flex gap-2">
            <button className="btn btn-dark">Save goal</button>
            <button type="button" className="btn" onClick={() => { setOpen(false); setError(""); }}>Cancel</button>
          </div>
        </form>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {goals.map((g) => {
          const pct = Math.min(100, (g.current / g.target) * 100);
          const reached = g.current >= g.target;
          return (
            <div key={g.id} className="card">
              <div className="flex items-start justify-between gap-3">
                <strong className="text-sm font-semibold">{label(g, orgs)}</strong>
                <button className="cursor-pointer text-muted hover:text-ink" onClick={() => remove(g)} title="Remove">
                  <X size={16} />
                </button>
              </div>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-cream">
                <div className={`h-full rounded-full ${reached ? "bg-mint" : "bg-ink"}`} style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-muted">
                <span>{round(g.current)} of {round(g.target)}</span>
                {reached ? <span className="chip bg-mint text-ink">Reached</span> : <span>{Math.round(pct)}%</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}