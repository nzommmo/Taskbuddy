import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { api, qs } from "../lib/api";
import { getRange, eachDay, isWeekend, parseISO, todayISO } from "../lib/dates";
import PeriodBar from "../components/PeriodBar";
import TaskForm from "../components/TaskForm";
import TaskCard from "../components/TaskCard";

export default function Tasks() {
  const [period, setPeriod] = useState("week");
  const [anchor, setAnchor] = useState(new Date());
  const [orgId, setOrgId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [orgs, setOrgs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [skillOptions, setSkillOptions] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [leave, setLeave] = useState([]);
  const [editing, setEditing] = useState(null); // null = closed, {} = new, task = edit
  const [tick, setTick] = useState(0);
  const [error, setError] = useState("");

  const { from, to } = useMemo(() => getRange(period, anchor), [period, anchor]);

  useEffect(() => {
    Promise.all([api.get("/api/orgs"), api.get("/api/projects")])
      .then(([o, p]) => { setOrgs(o); setProjects(p); })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    api.get("/api/skills").then((s) => setSkillOptions(s.map((x) => x.skill))).catch(() => {});
  }, [tick]);

  useEffect(() => {
    Promise.all([
      api.get("/api/tasks" + qs({ from, to, orgId, projectId })),
      api.get("/api/leave" + qs({ from, to })),
    ])
      .then(([t, l]) => { setTasks(t); setLeave(l); setError(""); })
      .catch((e) => setError(e.message));
  }, [from, to, orgId, projectId, tick]);

  const leaveDays = useMemo(() => {
    const rel = leave.filter((l) => !orgId || l.org_id == null || String(l.org_id) === orgId);
    return new Set(
      eachDay(from, to).filter((d) => rel.some((l) => l.start_date <= d && l.end_date >= d))
    );
  }, [leave, orgId, from, to]);

  async function save(data) {
    if (editing.id) await api.put(`/api/tasks/${editing.id}`, data);
    else await api.post("/api/tasks", data);
    setEditing(null);
    setTick((t) => t + 1);
  }

  async function remove() {
    if (!window.confirm(`Delete "${editing.title}"?`)) return;
    await api.del(`/api/tasks/${editing.id}`);
    setEditing(null);
    setTick((t) => t + 1);
  }

  const newTask = (extra = {}) =>
    setEditing({
      ...(orgId ? { org_id: Number(orgId) } : {}),
      ...(projectId && projectId !== "none" ? { project_id: Number(projectId) } : {}),
      ...extra,
    });

  const totalHours = tasks.reduce((s, t) => s + (t.hours || 0), 0);
  const today = todayISO();

  return (
    <>
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-4xl font-medium tracking-tight">Tasks</h2>
        {!editing && orgs.length > 0 && (
          <button className="btn btn-dark" onClick={() => newTask()}>
            <Plus size={16} /> Log task
          </button>
        )}
      </div>

      <PeriodBar
        {...{ period, setPeriod, anchor, setAnchor, orgs, orgId, setOrgId, projects, projectId, setProjectId }}
      />

      {error && <p className="mb-3 text-sm text-danger">{error}</p>}
      {orgs.length === 0 && (
        <p className="text-sm text-muted">Add an organization first, then you can log tasks against it.</p>
      )}

      {editing && (
        <TaskForm
          key={`${editing.id ?? "new"}-${editing.date ?? ""}`}
          orgs={orgs}
          projects={projects}
          skillOptions={skillOptions}
          initial={editing}
          onSave={save}
          onDelete={editing.id ? remove : undefined}
          onCancel={() => setEditing(null)}
        />
      )}

      <p className="mb-3 text-sm text-muted">
        {tasks.length} task{tasks.length !== 1 && "s"} · {totalHours} hours
      </p>

      {period === "week" ? (
        <div className="no-scrollbar overflow-x-auto pb-2">
          <div className="grid min-w-[980px] grid-cols-7 gap-3">
            {eachDay(from, to).map((d) => {
              const isToday = d === today;
              const dayTasks = tasks.filter((t) => t.date === d);
              return (
                <div key={d} className="flex flex-col gap-3">
                  <div
                    className={`rounded-2xl px-3 py-3 text-center ${
                      isToday ? "bg-ink text-cream" : "bg-sand"
                    } ${isWeekend(d) && !isToday ? "opacity-60" : ""}`}
                  >
                    <div className="text-[11px] font-medium uppercase tracking-wide opacity-70">
                      {parseISO(d).toLocaleDateString(undefined, { weekday: "long" })}
                    </div>
                    <div className="text-sm font-semibold">{`${d.slice(8)}/${d.slice(5, 7)}`}</div>
                  </div>

                  {leaveDays.has(d) && (
                    <div className="hatch rounded-2xl p-3 text-center text-xs font-medium text-muted">
                      On leave
                    </div>
                  )}

                  {dayTasks.map((t) => (
                    <TaskCard key={t.id} task={t} compact onClick={() => setEditing(t)} />
                  ))}

                  {orgs.length > 0 && !editing && (
                    <button
                      onClick={() => newTask({ date: d })}
                      className="cursor-pointer rounded-2xl border border-dashed border-line py-2 text-xs text-muted transition hover:bg-sand"
                    >
                      + Add
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {tasks.map((t) => (
            <TaskCard key={t.id} task={t} onClick={() => setEditing(t)} />
          ))}
          {tasks.length === 0 && orgs.length > 0 && (
            <p className="text-sm text-muted">Nothing logged for this period.</p>
          )}
        </div>
      )}
    </>
  );
}