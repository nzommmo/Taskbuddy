import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { api } from "../lib/api";
import { PALETTE, tint } from "../lib/colors";
import { fmtDate, todayISO } from "../lib/dates";
import { isLeft } from "../lib/orgs";

const empty = { name: "", role: "", color: PALETTE[0], start_date: "", end_date: "" };

function Projects({ org, projects, reload }) {
  const [name, setName] = useState("");
  const mine = projects.filter((p) => p.org_id === org.id);

  async function add(e) {
    e.preventDefault();
    if (!name.trim()) return;
    await api.post("/api/projects", { org_id: org.id, name });
    setName("");
    reload();
  }

  async function rename(p) {
    const next = window.prompt("Rename project", p.name);
    if (!next || next.trim() === p.name) return;
    await api.put(`/api/projects/${p.id}`, { name: next, status: p.status });
    reload();
  }

  async function remove(p) {
    if (!window.confirm(`Delete project "${p.name}"? Its tasks are kept, but will have no project.`)) return;
    await api.del(`/api/projects/${p.id}`);
    reload();
  }

  return (
    <div className="mt-4 border-t border-ink/10 pt-3">
      <p className="mb-2 text-xs font-medium text-ink/60">Projects</p>
      <div className="mb-2 flex flex-wrap gap-1.5">
        {mine.map((p) => (
          <span key={p.id} className="chip gap-1 bg-cream/80 text-ink">
            <button className="cursor-pointer" onClick={() => rename(p)} title="Rename">
              {p.name}
            </button>
            <button className="cursor-pointer opacity-50 hover:opacity-100" onClick={() => remove(p)} title="Delete">
              <X size={12} />
            </button>
          </span>
        ))}
        {mine.length === 0 && <span className="text-xs text-ink/50">No projects yet</span>}
      </div>
      <form onSubmit={add} className="flex gap-2">
        <input
          className="input !py-1.5"
          placeholder="New project, e.g. Crystal Rivers"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button className="btn btn-dark !px-3"><Plus size={16} /></button>
      </form>
    </div>
  );
}

function OrgCard({ org, projects, reload, onEdit, onRemove, onError }) {
  const [leaving, setLeaving] = useState(false);
  const [date, setDate] = useState(todayISO());
  const left = isLeft(org);
  const leavingSoon = !!org.end_date && !left;

  async function setEnd(end_date) {
    onError("");
    try {
      await api.put(`/api/orgs/${org.id}`, {
        name: org.name, role: org.role, color: org.color, start_date: org.start_date, end_date,
      });
      setLeaving(false);
      reload();
    } catch (err) {
      onError(err.message);
    }
  }

  return (
    <div className={`rounded-[1.25rem] p-4 ${left ? "opacity-80" : ""}`} style={{ background: tint(org.color, left ? 18 : 38) }}>
      <div className="flex items-start justify-between gap-2">
        <strong className="text-lg font-semibold">{org.name}</strong>
        {left && <span className="chip bg-cream/80 text-ink">Left</span>}
        {leavingSoon && <span className="chip bg-cream/80 text-ink">Leaving {fmtDate(org.end_date)}</span>}
      </div>
      <div className="text-sm text-ink/60">
        {org.role || "No role set"}
        {org.start_date && ` · ${org.start_date} → ${org.end_date || "present"}`}
      </div>

      {leaving ? (
        <div className="mt-4 flex flex-wrap items-end gap-2">
          <label className="field !min-w-40">Last day there
            <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <button className="btn btn-dark" onClick={() => date && setEnd(date)}>Mark as left</button>
          <button className="btn" onClick={() => setLeaving(false)}>Cancel</button>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn" onClick={() => onEdit(org)}>Edit</button>
          {left ? (
            <button className="btn" onClick={() => setEnd("")}>Rejoin</button>
          ) : (
            <button className="btn" onClick={() => setLeaving(true)}>Mark as left</button>
          )}
          <button className="btn btn-danger" onClick={() => onRemove(org)}>Delete</button>
        </div>
      )}

      <Projects org={org} projects={projects} reload={reload} />
    </div>
  );
}

export default function Organizations() {
  const [orgs, setOrgs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [editing, setEditing] = useState(null); // null = closed, {} = new, org = edit
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");

  const load = () =>
    Promise.all([api.get("/api/orgs"), api.get("/api/projects")])
      .then(([o, p]) => { setOrgs(o); setProjects(p); })
      .catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  function open(org) {
    setEditing(org || {});
    setForm(
      org
        ? { ...empty, ...Object.fromEntries(Object.entries(org).filter(([, v]) => v != null)) }
        : empty
    );
  }

  async function save(e) {
    e.preventDefault();
    setError("");
    try {
      if (editing.id) await api.put(`/api/orgs/${editing.id}`, form);
      else await api.post("/api/orgs", form);
      setEditing(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(org) {
    if (!window.confirm(`Delete "${org.name}"? This also deletes all its projects, tasks and leave. To keep your history, use "Mark as left" instead.`)) return;
    await api.del(`/api/orgs/${org.id}`);
    load();
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const current = orgs.filter((o) => !isLeft(o));
  const past = orgs.filter((o) => isLeft(o));

  const card = (o) => (
    <OrgCard key={o.id} org={o} projects={projects} reload={load} onEdit={open} onRemove={remove} onError={setError} />
  );

  return (
    <>
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-4xl font-medium tracking-tight">Organizations</h2>
        {!editing && (
          <button className="btn btn-dark" onClick={() => open()}>
            <Plus size={16} /> Add organization
          </button>
        )}
      </div>

      {error && <p className="mb-3 text-sm text-danger">{error}</p>}

      {editing && (
        <form onSubmit={save} className="card mb-5 flex flex-col gap-3">
          <div className="flex flex-wrap gap-3">
            <label className="field">Name
              <input className="input" value={form.name} onChange={set("name")} required />
            </label>
            <label className="field">Your role
              <input className="input" value={form.role} onChange={set("role")} />
            </label>
          </div>
          <div className="flex flex-wrap gap-3">
            <label className="field">Start date
              <input type="date" className="input" value={form.start_date} onChange={set("start_date")} />
            </label>
            <label className="field">Date you left (empty if you're still there)
              <input type="date" className="input" value={form.end_date} onChange={set("end_date")} />
            </label>
          </div>
          <div className="field">
            Color
            <div className="mt-1 flex gap-2">
              {PALETTE.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setForm({ ...form, color: c })}
                  style={{ background: c }}
                  className={`size-8 cursor-pointer rounded-full ${
                    form.color === c ? "ring-2 ring-ink ring-offset-2 ring-offset-sand" : ""
                  }`}
                />
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <button className="btn btn-dark">Save</button>
            <button type="button" className="btn" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}

      {orgs.length === 0 && !editing && (
        <p className="text-sm text-muted">No organizations yet. Add one to start logging tasks.</p>
      )}

      {current.length > 0 && <div className="grid gap-3 md:grid-cols-2">{current.map(card)}</div>}

      {past.length > 0 && (
        <>
          <h3 className="mb-3 mt-8 text-lg font-medium">Past organizations</h3>
          <p className="mb-3 text-sm text-muted">
            Your history here is kept. These no longer appear in Quick add or reminders.
          </p>
          <div className="grid gap-3 md:grid-cols-2">{past.map(card)}</div>
        </>
      )}
    </>
  );
}