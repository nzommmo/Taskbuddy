import { useEffect, useMemo, useState } from "react";
import { Copy, Download, Printer } from "lucide-react";
import { api, qs } from "../lib/api";
import { getRange, shiftAnchor, rangeLabel, fmtDate } from "../lib/dates";
import { summarize, fmtImpact } from "../lib/stats";
import PeriodBar from "../components/PeriodBar";

const PERIODS = ["week", "month", "quarter", "year"];
const hoursAndTasks = (h, n) => `${h ? `${h}h · ` : ""}${n} task${n !== 1 ? "s" : ""}`;

export default function Review() {
  const [period, setPeriod] = useState("quarter");
  const [anchor, setAnchor] = useState(new Date());
  const [orgId, setOrgId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [orgs, setOrgs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [cur, setCur] = useState([]);
  const [prev, setPrev] = useState([]);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const range = useMemo(() => getRange(period, anchor), [period, anchor]);
  const prevAnchor = useMemo(() => shiftAnchor(period, anchor, -1), [period, anchor]);
  const prevRange = useMemo(() => getRange(period, prevAnchor), [period, prevAnchor]);
  const label = rangeLabel(period, anchor);
  const prevLabel = rangeLabel(period, prevAnchor);

  useEffect(() => {
    Promise.all([api.get("/api/orgs"), api.get("/api/projects")])
      .then(([o, p]) => { setOrgs(o); setProjects(p); })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    Promise.all([
      api.get("/api/tasks" + qs({ ...range, orgId, projectId })),
      api.get("/api/tasks" + qs({ ...prevRange, orgId, projectId })),
    ])
      .then(([c, p]) => { setCur(c); setPrev(p); setError(""); })
      .catch((e) => setError(e.message));
  }, [range, prevRange, orgId, projectId]);

  const S = useMemo(() => summarize(cur), [cur]);
  const P = useMemo(() => summarize(prev), [prev]);
  const prevSkills = useMemo(() => new Map(P.skills.map((s) => [s.skill.toLowerCase(), s])), [P]);

  const scope =
    [
      orgs.find((o) => String(o.id) === orgId)?.name,
      projectId === "none" ? "No project" : projects.find((p) => String(p.id) === projectId)?.name,
    ].filter(Boolean).join(" / ") || "All organizations";

  const vs = (c, p) => {
    if (!p) return "no earlier data";
    const pct = Math.round(((c - p) / p) * 100);
    return `${pct > 0 ? "+" : ""}${pct}% vs ${prevLabel}`;
  };

  function markdown() {
    const L = [`# Work review: ${label}`, `*${scope}*`, ""];
    L.push("## Summary");
    L.push(`- Hours logged: ${S.hours} (${vs(S.hours, P.hours)})`);
    L.push(`- Tasks: ${S.count} (${vs(S.count, P.count)})`);
    L.push(`- Completed: ${S.done} (${vs(S.done, P.done)})`);
    L.push(`- Active days: ${S.activeDays}`, "");

    if (S.highlights.length) {
      L.push("## Highlights");
      S.highlights.slice(0, 10).forEach((t) => {
        const where = [t.org_name, t.project_name].filter(Boolean).join(" / ");
        const impact = fmtImpact(t);
        L.push(`- **${t.title}** (${fmtDate(t.date)}, ${where})${t.outcome ? `: ${t.outcome}` : ""}${impact ? ` [+${impact}]` : ""}`);
      });
      L.push("");
    }
    if (S.impact.length) {
      L.push("## Measured impact");
      S.impact.forEach((i) =>
        L.push(`- +${i.total} ${i.unit}`.trim() + ` (${i.count} task${i.count !== 1 ? "s" : ""})`)
      );
      L.push("");
    }
    if (S.skills.length) {
      L.push("## Skills");
      S.skills.forEach((s) =>
        L.push(`- ${s.skill}: ${hoursAndTasks(s.hours, s.tasks)}${prevSkills.has(s.skill.toLowerCase()) ? "" : " (new this period)"}`)
      );
      L.push("");
    }
    if (S.projects.length) {
      L.push("## Projects");
      S.projects.forEach((p) => L.push(`- ${p.name} (${p.org}): ${hoursAndTasks(p.hours, p.count)}`));
      L.push("");
    }
    if (cur.length) {
      L.push("## Work log");
      cur.forEach((t) =>
        L.push(`- ${t.date}: ${t.title}${t.project_name ? ` [${t.project_name}]` : ""}${t.hours ? ` (${t.hours}h)` : ""}`)
      );
    }
    return L.join("\n");
  }

  async function copy() {
    await navigator.clipboard.writeText(markdown());
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function download() {
    const url = URL.createObjectURL(new Blob([markdown()], { type: "text/markdown" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `review-${label.replace(/\s+/g, "-").toLowerCase()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const stats = [
    ["Hours", S.hours, vs(S.hours, P.hours), "bg-sun"],
    ["Tasks", S.count, vs(S.count, P.count), "bg-sky"],
    ["Completed", S.done, vs(S.done, P.done), "bg-blush"],
    ["Active days", S.activeDays, vs(S.activeDays, P.activeDays), "bg-sand"],
  ];

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-4xl font-medium tracking-tight">Review pack</h2>
          <p className="mt-1 text-sm text-muted">{label} · {scope}</p>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <button className="btn" onClick={copy}><Copy size={16} /> {copied ? "Copied" : "Copy Markdown"}</button>
          <button className="btn" onClick={download}><Download size={16} /> .md</button>
          <button className="btn btn-dark" onClick={() => window.print()}><Printer size={16} /> Save as PDF</button>
        </div>
      </div>

      <div className="no-print">
        <PeriodBar
          {...{ period, setPeriod, anchor, setAnchor, orgs, orgId, setOrgId, projects, projectId, setProjectId }}
          periods={PERIODS}
        />
      </div>

      {error && <p className="mb-3 text-sm text-danger">{error}</p>}

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([name, value, note, cls]) => (
          <div key={name} className={`rounded-[1.25rem] p-4 ${cls}`}>
            <span className="block text-xs font-medium opacity-70">{name}</span>
            <strong className="text-4xl font-medium">{value}</strong>
            <span className="mt-1 block text-xs opacity-70">{note}</span>
          </div>
        ))}
      </div>

      <h3 className="mb-3 text-lg font-medium">Highlights</h3>
      <div className="mb-5 flex flex-col gap-3">
        {S.highlights.slice(0, 10).map((t) => (
          <div key={t.id} className="card">
            <div className="flex items-start justify-between gap-3">
              <strong className="text-sm font-semibold">{t.title}</strong>
              {fmtImpact(t) && <span className="chip shrink-0 bg-sun text-ink">+{fmtImpact(t)}</span>}
            </div>
            {t.outcome && <p className="mt-1 text-sm">↳ {t.outcome}</p>}
            <p className="mt-1 text-xs text-muted">
              {fmtDate(t.date)} · {t.org_name}{t.project_name && ` · ${t.project_name}`}
            </p>
          </div>
        ))}
        {S.highlights.length === 0 && (
          <p className="text-sm text-muted">Add outcomes or impact numbers to tasks and they'll be summarised here.</p>
        )}
      </div>

      {S.impact.length > 0 && (
        <>
          <h3 className="mb-3 text-lg font-medium">Measured impact</h3>
          <div className="mb-5 flex flex-wrap gap-2">
            {S.impact.map((i) => (
              <span key={i.unit} className="chip bg-sun px-3 py-1.5 text-sm text-ink">
                +{i.total} {i.unit} · {i.count} task{i.count !== 1 && "s"}
              </span>
            ))}
          </div>
        </>
      )}

      <h3 className="mb-3 text-lg font-medium">Skills</h3>
      <div className="card mb-5">
        {S.skills.length === 0 && <p className="text-sm text-muted">No skills tagged in this period.</p>}
        <div className="flex flex-col gap-2">
          {S.skills.map((s) => {
            const before = prevSkills.get(s.skill.toLowerCase());
            return (
              <div key={s.skill} className="flex items-center justify-between gap-3 text-sm">
                <span>{s.skill}</span>
                <span className="flex items-center gap-2 text-xs text-muted">
                  {!before && <span className="chip bg-mint text-ink">new</span>}
                  {hoursAndTasks(s.hours, s.tasks)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <h3 className="mb-3 text-lg font-medium">Projects</h3>
      <div className="mb-5 grid gap-3 md:grid-cols-2">
        {S.projects.map((p) => (
          <div key={p.key} className="card">
            <strong className="font-semibold">{p.name}</strong>
            <div className="text-xs text-muted">{p.org}</div>
            <div className="mt-2 text-sm">{hoursAndTasks(p.hours, p.count)}</div>
          </div>
        ))}
      </div>

      <h3 className="mb-3 text-lg font-medium">Work log</h3>
      <div className="card">
        <ul className="flex flex-col gap-1.5 text-sm">
          {cur.map((t) => (
            <li key={t.id} className="flex gap-3">
              <span className="w-24 shrink-0 text-muted">{t.date}</span>
              <span>
                {t.title}
                {t.project_name && <span className="text-muted"> · {t.project_name}</span>}
              </span>
            </li>
          ))}
          {cur.length === 0 && <li className="text-muted">Nothing logged in this period.</li>}
        </ul>
      </div>
    </>
  );
}