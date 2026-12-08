import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api, qs } from "../lib/api";
import { tint } from "../lib/colors";
import { getRange, eachDay, isWeekend, parseISO, fmtDate, todayISO } from "../lib/dates";
import { summarize, fmtImpact } from "../lib/stats";
import PeriodBar from "../components/PeriodBar";
import GoalsPanel from "../components/GoalsPanel";

export default function Dashboard() {
  const [period, setPeriod] = useState("week");
  const [anchor, setAnchor] = useState(new Date());
  const [orgId, setOrgId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [orgs, setOrgs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [leave, setLeave] = useState([]);
  const [error, setError] = useState("");

  const { from, to } = useMemo(() => getRange(period, anchor), [period, anchor]);

  useEffect(() => {
    Promise.all([api.get("/api/orgs"), api.get("/api/projects")])
      .then(([o, p]) => { setOrgs(o); setProjects(p); })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    Promise.all([
      api.get("/api/tasks" + qs({ from, to, orgId, projectId })),
      api.get("/api/leave" + qs({ from, to })),
    ])
      .then(([t, l]) => { setTasks(t); setLeave(l); setError(""); })
      .catch((e) => setError(e.message));
  }, [from, to, orgId, projectId]);

  const relevantLeave = useMemo(
    () => leave.filter((l) => !orgId || l.org_id == null || String(l.org_id) === orgId),
    [leave, orgId]
  );

  const leaveDays = useMemo(() => {
    const set = new Set();
    eachDay(from, to).forEach((d) => {
      if (!isWeekend(d) && relevantLeave.some((l) => l.start_date <= d && l.end_date >= d)) set.add(d);
    });
    return set;
  }, [from, to, relevantLeave]);

  const visibleOrgs = orgId ? orgs.filter((o) => String(o.id) === orgId) : orgs;

  const summary = useMemo(() => summarize(tasks), [tasks]);
  const avgPerDay = summary.activeDays ? summary.hours / summary.activeDays : 0;
  const byHours = summary.skills.some((s) => s.hours > 0);
  const maxSkill = Math.max(1, ...summary.skills.map((s) => (byHours ? s.hours : s.tasks)));

  const perOrg = useMemo(
    () =>
      visibleOrgs.map((o) => {
        const mine = tasks.filter((t) => t.org_id === o.id);
        return {
          ...o,
          hours: mine.reduce((s, t) => s + (t.hours || 0), 0),
          count: mine.length,
          done: mine.filter((t) => t.status === "done").length,
        };
      }),
    [visibleOrgs, tasks]
  );

  const { buckets, max } = useMemo(() => {
    let list;
    if (period === "year") {
      const y = anchor.getFullYear();
      list = Array.from({ length: 12 }, (_, i) => ({
        key: `${y}-${String(i + 1).padStart(2, "0")}`,
        label: new Date(2000, i, 1).toLocaleDateString(undefined, { month: "short" }),
        byOrg: {}, total: 0, leave: false,
      }));
    } else {
      list = eachDay(from, to).map((d) => ({
        key: d,
        label:
          period === "week"
            ? parseISO(d).toLocaleDateString(undefined, { weekday: "short" })
            : String(parseISO(d).getDate()),
        byOrg: {}, total: 0, leave: leaveDays.has(d),
      }));
    }
    const index = Object.fromEntries(list.map((b) => [b.key, b]));
    tasks.forEach((t) => {
      const b = index[period === "year" ? t.date.slice(0, 7) : t.date];
      if (!b) return;
      b.byOrg[t.org_id] = (b.byOrg[t.org_id] || 0) + (t.hours || 0);
      b.total += t.hours || 0;
    });
    return { buckets: list, max: Math.max(1, ...list.map((b) => b.total)) };
  }, [period, anchor, from, to, tasks, leaveDays]);

  const today = todayISO();
  const isNow = (key) => (period === "year" ? key === today.slice(0, 7) : key === today);
  const outcomes = tasks.filter((t) => t.outcome).slice(0, 8);

  const statCards = [
    ["Hours logged", summary.hours, "bg-sun"],
    ["Tasks", summary.count, "bg-sky"],
    ["Completed", summary.done, "bg-blush"],
    ["Avg hrs / active day", avgPerDay.toFixed(1), "bg-sand"],
    ["Leave days", leaveDays.size, "bg-ink text-cream"],
  ];

  return (
    <>
      <h2 className="mb-5 text-4xl font-medium tracking-tight">Your {period} at a glance</h2>

      <PeriodBar
        {...{ period, setPeriod, anchor, setAnchor, orgs, orgId, setOrgId, projects, projectId, setProjectId }}
      />

      {error && <p className="mb-3 text-sm text-danger">{error}</p>}
      {orgs.length === 0 && (
        <p className="mb-3 text-sm text-muted">
          Start by <Link to="/organizations" className="underline">adding an organization</Link>.
        </p>
      )}

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-5">
        {statCards.map(([label, value, cls]) => (
          <div key={label} className={`rounded-[1.25rem] p-4 ${cls}`}>
            <span className="block text-xs font-medium opacity-70">{label}</span>
            <strong className="text-4xl font-medium">{value}</strong>
          </div>
        ))}
      </div>

      <GoalsPanel orgs={orgs} />

      <div className="card mb-5">
        <h3 className="text-lg font-medium">
          {period === "year" ? "Hours per month" : "Hours per day"}
        </h3>
        <div className="no-scrollbar mt-4 flex items-end gap-1.5 overflow-x-auto">
          {buckets.map((b) => (
            <div
              key={b.key}
              title={`${b.label}: ${b.total}h${b.leave ? " (leave)" : ""}`}
              className="flex min-w-0 flex-1 flex-col items-center gap-1.5"
            >
              <div
                className={`flex h-44 w-full flex-col-reverse overflow-hidden rounded-xl bg-cream ${
                  b.leave ? "hatch" : ""
                }`}
              >
                {visibleOrgs.map((o) =>
                  b.byOrg[o.id] ? (
                    <div
                      key={o.id}
                      className="w-full"
                      style={{ height: `${(b.byOrg[o.id] / max) * 100}%`, background: o.color }}
                    />
                  ) : null
                )}
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  isNow(b.key) ? "bg-ink text-cream" : "text-muted"
                }`}
              >
                {b.label}
              </span>
              {b.leave && <span className="text-[10px] text-muted">leave</span>}
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-4 text-sm">
          {visibleOrgs.map((o) => (
            <span key={o.id} className="flex items-center gap-2">
              <i className="size-3 rounded-full" style={{ background: o.color }} />
              {o.name}
            </span>
          ))}
        </div>
      </div>

      <h3 className="mb-3 text-lg font-medium">Skills used</h3>
      <div className="card mb-5">
        {summary.skills.length === 0 ? (
          <p className="text-sm text-muted">Tag tasks with skills and your mix will show up here.</p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {summary.skills.slice(0, 8).map((s) => {
              const v = byHours ? s.hours : s.tasks;
              return (
                <div key={s.skill} className="flex items-center gap-3 text-sm">
                  <span className="w-36 shrink-0 truncate">{s.skill}</span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-cream">
                    <div className="h-full rounded-full bg-ink" style={{ width: `${(v / maxSkill) * 100}%` }} />
                  </div>
                  <span className="w-28 shrink-0 text-right text-xs text-muted">
                    {byHours && `${s.hours}h · `}{s.tasks} task{s.tasks !== 1 && "s"}
                  </span>
                </div>
              );
            })}
          </div>
        )}
        {summary.impact.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-ink/10 pt-3">
            {summary.impact.map((i) => (
              <span key={i.unit} className="chip bg-sun text-ink">+{i.total} {i.unit}</span>
            ))}
          </div>
        )}
      </div>

      <h3 className="mb-3 text-lg font-medium">By organization</h3>
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {perOrg.map((o) => (
          <div key={o.id} className="rounded-[1.25rem] p-4" style={{ background: tint(o.color) }}>
            <strong className="font-semibold">{o.name}</strong>
            <div className="text-sm text-ink/60">{o.role || "\u00A0"}</div>
            <div className="mt-3 flex gap-6">
              {[["hours", o.hours], ["tasks", o.count], ["done", o.done]].map(([k, v]) => (
                <div key={k} className="flex flex-col">
                  <b className="text-3xl font-medium">{v}</b>
                  <span className="text-xs text-ink/60">{k}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <h3 className="mb-3 text-lg font-medium">By project</h3>
      <div className="mb-5 grid gap-3 md:grid-cols-2">
        {summary.projects.map((p) => {
          const share = summary.hours ? (p.hours / summary.hours) * 100 : 0;
          return (
            <div key={p.key} className="card">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <strong className="font-semibold">{p.name}</strong>
                  <div className="text-xs text-muted">{p.org}</div>
                </div>
                <span className="text-2xl font-medium">{p.hours}h</span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-cream">
                <div className="h-full rounded-full" style={{ width: `${share}%`, background: p.color }} />
              </div>
              <div className="mt-2 text-xs text-muted">
                {p.count} task{p.count !== 1 && "s"} · {p.done} done · {share.toFixed(0)}% of hours
              </div>
            </div>
          );
        })}
        {summary.projects.length === 0 && (
          <p className="text-sm text-muted">No tasks in this period.</p>
        )}
      </div>

      <h3 className="mb-3 text-lg font-medium">Outcomes this period</h3>
      <div className="grid gap-3 md:grid-cols-2">
        {outcomes.map((t) => (
          <div key={t.id} className="card flex items-start gap-3">
            <span className="mt-1.5 size-3 shrink-0 rounded-full" style={{ background: t.org_color }} />
            <div className="min-w-0">
              <strong className="text-sm font-semibold">{t.title}</strong>
              <p className="text-sm">↳ {t.outcome}</p>
              {fmtImpact(t) && <span className="chip mt-1 bg-sun text-ink">+{fmtImpact(t)}</span>}
              <p className="text-xs text-muted">
                {fmtDate(t.date)} · {t.org_name}{t.project_name && ` · ${t.project_name}`}
              </p>
            </div>
          </div>
        ))}
        {outcomes.length === 0 && (
          <p className="text-sm text-muted">Add an outcome to your tasks and they'll show up here.</p>
        )}
      </div>
    </>
  );
}