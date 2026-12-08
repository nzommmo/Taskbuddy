import { useState } from "react";
import { X } from "lucide-react";
import { todayISO } from "../lib/dates";
import { isLeft } from "../lib/orgs";

const UNIT_SUGGESTIONS = ["registrations", "leads", "%", "hours saved", "revenue", "users"];

export default function TaskForm({
  orgs, projects = [], skillOptions = [], initial = {}, onSave, onDelete, onCancel,
}) {
  const [f, setF] = useState(() => {
    const base = {
      org_id: (orgs.find((o) => !isLeft(o)) ?? orgs[0])?.id ?? "",
      project_id: "",
      date: todayISO(),
      title: "",
      description: "",
      hours: "",
      status: "done",
      outcome: "",
      impact_value: "",
      impact_unit: "",
    };
    Object.keys(initial).forEach((k) => {
      if (initial[k] != null) base[k] = initial[k];
    });
    return base;
  });
  const [skills, setSkills] = useState(() => [...(initial.skills || [])]);
  const [skillText, setSkillText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const orgProjects = projects.filter((p) => String(p.org_id) === String(f.org_id));
  const currentOrgs = orgs.filter((o) => !isLeft(o));
  const pastOrgs = orgs.filter((o) => isLeft(o));

  function withSkills(current, text) {
    const next = [...current];
    text.split(",").map((s) => s.trim()).filter(Boolean).forEach((s) => {
      if (!next.some((x) => x.toLowerCase() === s.toLowerCase())) next.push(s);
    });
    return next.slice(0, 10);
  }

  function onSkillKey(e) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      setSkills(withSkills(skills, skillText));
      setSkillText("");
    } else if (e.key === "Backspace" && !skillText && skills.length) {
      setSkills(skills.slice(0, -1));
    }
  }

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSave({
        ...f,
        org_id: Number(f.org_id),
        project_id: f.project_id ? Number(f.project_id) : null,
        hours: Number(f.hours) || 0,
        skills: withSkills(skills, skillText), // includes text typed but not yet confirmed
        impact_value: f.impact_value === "" ? null : Number(f.impact_value),
        impact_unit: f.impact_unit || null,
      });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="card mb-5 flex flex-col gap-3">
      <div className="flex flex-wrap gap-3">
        <label className="field">Organization
          <select
            className="input"
            value={f.org_id}
            onChange={(e) => setF({ ...f, org_id: e.target.value, project_id: "" })}
            required
          >
            {currentOrgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            {pastOrgs.length > 0 && (
              <optgroup label="Past organizations">
                {pastOrgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </optgroup>
            )}
          </select>
        </label>
        <label className="field">Project
          <select className="input" value={f.project_id} onChange={set("project_id")}>
            <option value="">No project</option>
            {orgProjects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <label className="field">Date
          <input type="date" className="input" value={f.date} onChange={set("date")} required />
        </label>
        <label className="field">Hours
          <input type="number" min="0" step="0.25" className="input" value={f.hours} onChange={set("hours")} />
        </label>
        <label className="field">Status
          <select className="input" value={f.status} onChange={set("status")}>
            <option value="done">Done</option>
            <option value="in_progress">In progress</option>
            <option value="blocked">Blocked</option>
          </select>
        </label>
      </div>

      <label className="field">Task
        <input className="input" value={f.title} onChange={set("title")} placeholder="What did you work on?" required />
      </label>
      <label className="field">Details (optional)
        <textarea rows="2" className="input" value={f.description} onChange={set("description")} />
      </label>

      <div className="field">
        Skills used (optional)
        <div className="input flex flex-wrap items-center gap-1.5 !py-1.5">
          {skills.map((s) => (
            <span key={s} className="chip gap-1 bg-sun/60 text-ink">
              {s}
              <button
                type="button"
                className="cursor-pointer opacity-60 hover:opacity-100"
                onClick={() => setSkills(skills.filter((x) => x !== s))}
              >
                <X size={12} />
              </button>
            </span>
          ))}
          <input
            list="skill-options"
            className="min-w-32 flex-1 bg-transparent py-1 outline-none"
            placeholder={skills.length ? "" : "e.g. email marketing, API integration"}
            value={skillText}
            onChange={(e) => setSkillText(e.target.value)}
            onKeyDown={onSkillKey}
            onBlur={() => {
              if (skillText.trim()) {
                setSkills(withSkills(skills, skillText));
                setSkillText("");
              }
            }}
          />
          <datalist id="skill-options">
            {skillOptions.map((s) => <option key={s} value={s} />)}
          </datalist>
        </div>
      </div>

      <label className="field">Outcome / impact (optional)
        <input className="input" value={f.outcome} onChange={set("outcome")} placeholder="What changed because of this work?" />
      </label>

      <div className="flex flex-wrap gap-3">
        <label className="field">Impact number (optional)
          <input type="number" step="any" className="input" value={f.impact_value} onChange={set("impact_value")} placeholder="e.g. 28" />
        </label>
        <label className="field">Unit
          <input list="impact-units" className="input" value={f.impact_unit} onChange={set("impact_unit")} placeholder="e.g. registrations" />
          <datalist id="impact-units">
            {UNIT_SUGGESTIONS.map((u) => <option key={u} value={u} />)}
          </datalist>
        </label>
      </div>

      {error && <p className="text-sm text-danger">{error}</p>}

      <div className="flex gap-2">
        <button className="btn btn-dark" disabled={saving}>{saving ? "Saving…" : "Save task"}</button>
        <button type="button" className="btn" onClick={onCancel}>Cancel</button>
        {onDelete && (
          <button type="button" className="btn btn-danger ml-auto" onClick={onDelete}>Delete</button>
        )}
      </div>
    </form>
  );
}