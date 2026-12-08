import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Sparkles, X, Zap } from "lucide-react";
import { api } from "../lib/api";
import { fmtDate, todayISO } from "../lib/dates";
import { isLeft } from "../lib/orgs";
import { loadDefaults, parseQuick, saveDefaults } from "../lib/quickParse";
import { parseNotesLocal } from "../lib/notesParse";

export default function QuickAddModal({ initial = {}, onClose }) {
  const [tab, setTab] = useState("quick"); // quick | notes
  const [orgs, setOrgs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [ready, setReady] = useState(false);
  const [defaults, setDefaults] = useState(loadDefaults);

  // quick add
  const [text, setText] = useState("");
  const [ov, setOv] = useState(initial.date ? { date: initial.date } : {}); // manual overrides
  // paste notes
  const [notes, setNotes] = useState("");
  const [rows, setRows] = useState(null);
  const [info, setInfo] = useState("");

  const [saving, setSaving] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState([]);
  const inputRef = useRef(null);

  // Esc closes; ref keeps the handler pointing at the latest "saved" list
  const closeRef = useRef();
  closeRef.current = () => onClose(saved.length > 0);
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // only organizations you're still part of are offered here
  useEffect(() => {
    Promise.all([api.get("/api/orgs"), api.get("/api/projects")])
      .then(([o, p]) => {
        const current = o.filter((x) => !isLeft(x));
        const ids = new Set(current.map((x) => x.id));
        setOrgs(current);
        setProjects(p.filter((x) => ids.has(x.org_id)));
        setReady(true);
      })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (ready && tab === "quick") inputRef.current?.focus();
  }, [ready, tab]);

  const baseOrg = orgs.find((o) => o.id === defaults.org_id)?.id ?? orgs[0]?.id ?? "";

  // ---------- quick add: combine typed text, manual overrides and remembered defaults ----------
  const parsed = parseQuick(text, { orgs, projects });
  const org_id = ov.org_id ?? parsed.org_id ?? baseOrg;
  let project_id =
    ov.project_id !== undefined
      ? ov.project_id
      : parsed.project_id ??
        (parsed.org_id == null && org_id === defaults.org_id ? defaults.project_id ?? null : null);
  if (project_id && !projects.some((p) => p.id === project_id && p.org_id === org_id)) project_id = null;
  const date = ov.date ?? parsed.date ?? initial.date ?? todayISO();
  const hours = ov.hours !== undefined ? ov.hours : parsed.hours ?? defaults.hours ?? "";
  const orgProjects = projects.filter((p) => p.org_id === org_id);

  async function saveQuick(e) {
    e.preventDefault();
    const title = parsed.title.trim();
    if (!title) return setError("Type what you did first.");
    if (!org_id) return setError("Add an organization first.");
    setSaving(true);
    setError("");
    try {
      await api.post("/api/tasks", {
        org_id: Number(org_id),
        project_id: project_id || null,
        date,
        title,
        hours: Number(hours) || 0,
        status: "done",
        skills: parsed.skills,
      });
      const next = { org_id: Number(org_id), project_id: project_id || null, hours: Number(hours) || 0 };
      saveDefaults(next);
      setDefaults(next);
      setSaved((l) => [...l, title]);
      setText("");
      setOv((o) => (o.date ? { date: o.date } : {})); // keep the chosen day for the next entry
      inputRef.current?.focus();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // ---------- paste notes: AI when available, built-in rules otherwise ----------
  async function turnIntoTasks() {
    setParsing(true);
    setError("");
    setInfo("");
    let list;
    try {
      const r = await api.post("/api/ai/parse-tasks", { text: notes, today: todayISO() });
      list = r.tasks;
    } catch (err) {
      // no key, quota used up, or the service is down: fall back to the built-in rules
      list = parseNotesLocal(notes, { orgs, projects });
      setInfo(`${err.message} I split your notes with the built-in rules instead, so check each row.`);
    }
    if (!list.length) {
      setError(
        "I couldn't find any work in that text. Try one item per line, with day headings like \"Mon:\"."
      );
    } else {
      setRows(
        list.map((t, i) => ({
          ...t,
          key: i,
          include: true,
          org_id: orgs.some((o) => o.id === t.org_id) ? t.org_id : baseOrg,
          hours: t.hours || "",
        }))
      );
    }
    setParsing(false);
  }

  const patchRow = (key, patch) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  async function saveRows() {
    const chosen = rows.filter((r) => r.include && r.title.trim());
    if (!chosen.length) return setError("Select at least one task to save.");
    if (chosen.some((r) => !r.org_id)) return setError("Choose an organization for every task.");
    setSaving(true);
    setError("");
    try {
      await api.post("/api/tasks/batch", {
        tasks: chosen.map((r) => ({
          org_id: Number(r.org_id),
          project_id: r.project_id || null,
          date: r.date,
          title: r.title.trim(),
          description: r.description || null,
          outcome: r.outcome || null,
          hours: Number(r.hours) || 0,
          status: "done",
          skills: r.skills || [],
        })),
      });
      setSaved((l) => [...l, ...chosen.map((r) => r.title.trim())]);
      setRows(null);
      setNotes("");
      setInfo("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const tabBtn = (id, label, Icon) => (
    <button
      type="button"
      onClick={() => { setTab(id); setError(""); }}
      className={`flex cursor-pointer items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium transition ${
        tab === id ? "bg-ink text-cream" : "text-muted hover:text-ink"
      }`}
    >
      <Icon size={15} /> {label}
    </button>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/40 p-4 pt-[8vh]"
      onMouseDown={(e) => e.target === e.currentTarget && closeRef.current()}
    >
      <div role="dialog" aria-modal="true" className="w-full max-w-2xl rounded-3xl bg-cream p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex rounded-full bg-sand p-1">
            {tabBtn("quick", "Quick add", Zap)}
            {tabBtn("notes", "Paste notes", Sparkles)}
          </div>
          <button className="icon-btn" onClick={() => closeRef.current()} title="Close (Esc)">
            <X size={18} />
          </button>
        </div>

        {ready && orgs.length === 0 && (
          <p className="text-sm text-muted">
            You have no current organization. Add one, or rejoin a past one.{" "}
            <Link to="/organizations" className="underline" onClick={() => closeRef.current()}>
              Go to Organizations
            </Link>
          </p>
        )}

        {/* ---------------- quick add ---------------- */}
        {tab === "quick" && orgs.length > 0 && (
          <form onSubmit={saveQuick}>
            <input
              ref={inputRef}
              className="input !py-3 text-base"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="What did you do?  Fixed login bug 2h @acme #portal yesterday"
              autoComplete="off"
            />
            <p className="mt-2 text-xs text-muted">
              <b>@org</b> · <b>#project</b> · <b>+skill</b> · <b>2h</b> or <b>90m</b> · <b>today</b>, <b>yesterday</b>,{" "}
              <b>on mon</b> · Enter saves
            </p>

            <div className="mt-3 flex flex-wrap gap-3">
              <label className="field">Organization
                <select
                  className="input"
                  value={org_id}
                  onChange={(e) => setOv((o) => ({ ...o, org_id: Number(e.target.value), project_id: null }))}
                >
                  {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
              </label>
              <label className="field">Project
                <select
                  className="input"
                  value={project_id ?? ""}
                  onChange={(e) => setOv((o) => ({ ...o, project_id: e.target.value ? Number(e.target.value) : null }))}
                >
                  <option value="">No project</option>
                  {orgProjects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
              <label className="field">Date
                <input type="date" className="input" value={date} onChange={(e) => setOv((o) => ({ ...o, date: e.target.value }))} />
              </label>
              <label className="field !min-w-24 !flex-none">Hours
                <input
                  type="number" min="0" step="0.25" className="input w-24"
                  value={hours}
                  onChange={(e) => setOv((o) => ({ ...o, hours: e.target.value }))}
                />
              </label>
            </div>

            {parsed.skills.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {parsed.skills.map((s) => <span key={s} className="chip bg-sun/60 text-ink">{s}</span>)}
              </div>
            )}
            {parsed.unknownOrg && (
              <p className="mt-2 text-xs text-danger">No current organization matches "@{parsed.unknownOrg}".</p>
            )}
            {parsed.unknownProject && (
              <p className="mt-2 text-xs text-danger">No project matches "#{parsed.unknownProject}".</p>
            )}
            {saved.length > 0 && (
              <p className="mt-3 flex items-center gap-2 text-sm">
                <Check size={16} /> Logged {saved.length}: {saved[saved.length - 1]}
              </p>
            )}
            {error && <p className="mt-3 text-sm text-danger">{error}</p>}

            <div className="mt-4 flex gap-2">
              <button className="btn btn-dark" disabled={saving || !ready}>{saving ? "Saving…" : "Save"}</button>
              <button type="button" className="btn" onClick={() => closeRef.current()}>
                {saved.length ? "Done" : "Cancel"}
              </button>
              <span className="ml-auto self-center text-xs text-muted">{fmtDate(date)}</span>
            </div>
          </form>
        )}

        {/* ---------------- paste notes ---------------- */}
        {tab === "notes" && orgs.length > 0 && (
          <div>
            {!rows ? (
              <>
                <textarea
                  rows="8"
                  className="input"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={"Paste rough notes from your week, for example:\n\nMon:\n- Debugged the Zoho sync 2h\n- Call with Clarence about Vol 11\nTue: wrote the invite emails; reviewed speaker briefs 3h"}
                />
                <p className="mt-2 text-xs text-muted">
                  Works best with one item per line (or separated by <b>;</b>) and day headings like <b>Mon:</b>. You
                  review and edit everything before anything is saved. If an AI key is set up on the server, your notes
                  are sent to that provider; otherwise they never leave your machine.
                </p>
                {saved.length > 0 && (
                  <p className="mt-3 flex items-center gap-2 text-sm">
                    <Check size={16} /> Logged {saved.length} task{saved.length !== 1 && "s"} so far
                  </p>
                )}
                {error && <p className="mt-3 text-sm text-danger">{error}</p>}
                <div className="mt-4 flex gap-2">
                  <button className="btn btn-dark" onClick={turnIntoTasks} disabled={parsing || notes.trim().length < 10}>
                    <Sparkles size={16} /> {parsing ? "Reading your notes…" : "Turn into tasks"}
                  </button>
                  <button className="btn" onClick={() => closeRef.current()}>{saved.length ? "Done" : "Cancel"}</button>
                </div>
              </>
            ) : (
              <>
                <p className="mb-3 text-sm text-muted">
                  Found {rows.length} task{rows.length !== 1 && "s"}. Fix anything that's off, untick what you don't want.
                </p>
                {info && <p className="mb-3 rounded-xl bg-sun/60 px-3 py-2 text-sm">{info}</p>}
                <div className="flex max-h-[50vh] flex-col gap-3 overflow-y-auto pr-1">
                  {rows.map((r) => (
                    <div key={r.key} className={`card flex flex-col gap-2 ${r.include ? "" : "opacity-50"}`}>
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox" className="size-4 accent-ink" checked={r.include}
                          onChange={(e) => patchRow(r.key, { include: e.target.checked })}
                        />
                        <input className="input" value={r.title} onChange={(e) => patchRow(r.key, { title: e.target.value })} />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <input type="date" className="input !w-auto" value={r.date} onChange={(e) => patchRow(r.key, { date: e.target.value })} />
                        <select
                          className="input !w-auto" value={r.org_id}
                          onChange={(e) => patchRow(r.key, { org_id: Number(e.target.value), project_id: null })}
                        >
                          {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                        </select>
                        <select
                          className="input !w-auto" value={r.project_id ?? ""}
                          onChange={(e) => patchRow(r.key, { project_id: e.target.value ? Number(e.target.value) : null })}
                        >
                          <option value="">No project</option>
                          {projects.filter((p) => p.org_id === Number(r.org_id)).map((p) => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                          ))}
                        </select>
                        <input
                          type="number" min="0" step="0.25" placeholder="hours" className="input !w-24"
                          value={r.hours} onChange={(e) => patchRow(r.key, { hours: e.target.value })}
                        />
                      </div>
                      {(r.skills?.length > 0 || r.outcome) && (
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          {r.skills?.map((s) => <span key={s} className="chip bg-sun/60 text-ink">{s}</span>)}
                          {r.outcome && <span className="text-muted">↳ {r.outcome}</span>}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                {error && <p className="mt-3 text-sm text-danger">{error}</p>}
                <div className="mt-4 flex gap-2">
                  <button className="btn btn-dark" onClick={saveRows} disabled={saving}>
                    {saving ? "Saving…" : `Save ${rows.filter((r) => r.include).length} task${rows.filter((r) => r.include).length !== 1 ? "s" : ""}`}
                  </button>
                  <button className="btn" onClick={() => { setRows(null); setError(""); setInfo(""); }}>Back</button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}