import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { api } from "../lib/api";

const TYPES = [
  { value: "annual", label: "Annual leave" },
  { value: "sick", label: "Sick leave" },
  { value: "public_holiday", label: "Public holiday" },
  { value: "other", label: "Other" },
];

const empty = { org_id: "", start_date: "", end_date: "", type: "annual", note: "" };

export default function Leave() {
  const [orgs, setOrgs] = useState([]);
  const [leave, setLeave] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");

  const load = () => api.get("/api/leave").then(setLeave).catch((e) => setError(e.message));
  useEffect(() => {
    api.get("/api/orgs").then(setOrgs).catch((e) => setError(e.message));
    load();
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    if (form.end_date < form.start_date) {
      setError("End date can't be before the start date.");
      return;
    }
    setError("");
    try {
      await api.post("/api/leave", { ...form, org_id: form.org_id ? Number(form.org_id) : null });
      setForm(empty);
      setOpen(false);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(l) {
    if (!window.confirm("Delete this leave entry?")) return;
    await api.del(`/api/leave/${l.id}`);
    load();
  }

  const orgName = (id) => orgs.find((o) => o.id === id)?.name ?? "All organizations";
  const typeLabel = (v) => TYPES.find((t) => t.value === v)?.label ?? v;

  return (
    <>
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-4xl font-medium tracking-tight">Leave</h2>
        {!open && (
          <button className="btn btn-dark" onClick={() => setOpen(true)}>
            <Plus size={16} /> Add leave
          </button>
        )}
      </div>

      {error && <p className="mb-3 text-sm text-danger">{error}</p>}

      {open && (
        <form onSubmit={save} className="card mb-5 flex flex-col gap-3">
          <div className="flex flex-wrap gap-3">
            <label className="field">Applies to
              <select className="input" value={form.org_id} onChange={set("org_id")}>
                <option value="">All organizations</option>
                {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </label>
            <label className="field">Type
              <select className="input" value={form.type} onChange={set("type")}>
                {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </label>
            <label className="field">From
              <input type="date" className="input" value={form.start_date} onChange={set("start_date")} required />
            </label>
            <label className="field">To
              <input type="date" className="input" value={form.end_date} onChange={set("end_date")} required />
            </label>
          </div>
          <label className="field">Note (optional)
            <input className="input" value={form.note} onChange={set("note")} />
          </label>
          <div className="flex gap-2">
            <button className="btn btn-dark">Save</button>
            <button type="button" className="btn" onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {leave.map((l) => (
          <div key={l.id} className="card hatch flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <strong className="font-semibold">{l.start_date} → {l.end_date}</strong>
              <div className="text-sm text-muted">
                {typeLabel(l.type)} · {orgName(l.org_id)}
                {l.note && ` · ${l.note}`}
              </div>
            </div>
            <button className="btn btn-danger" onClick={() => remove(l)}>Delete</button>
          </div>
        ))}
        {leave.length === 0 && <p className="text-sm text-muted">No leave recorded.</p>}
      </div>
    </>
  );
}