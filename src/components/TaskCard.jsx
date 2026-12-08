import { tint } from "../lib/colors";
import { fmtDate } from "../lib/dates";
import { fmtImpact } from "../lib/stats";

export const STATUS = {
  done: { label: "Done", cls: "bg-ink text-cream" },
  in_progress: { label: "In progress", cls: "bg-blush text-ink" },
  blocked: { label: "Blocked", cls: "bg-cream text-danger" },
};

export default function TaskCard({ task, onClick, compact = false }) {
  const s = STATUS[task.status] || { label: task.status, cls: "bg-cream text-ink" };
  const impact = fmtImpact(task);
  return (
    <button
      onClick={onClick}
      style={{ background: tint(task.org_color) }}
      className="w-full cursor-pointer rounded-2xl p-3 text-left transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <strong className="block text-sm font-semibold leading-snug">{task.title}</strong>
      <div className="mt-1 text-xs text-ink/60">
        {!compact && `${fmtDate(task.date)} · `}
        {task.org_name} · {task.hours}h
      </div>
      {!compact && task.description && <p className="mt-2 text-sm">{task.description}</p>}
      {task.outcome && <p className="mt-2 text-xs text-ink/80">↳ {task.outcome}</p>}

      <div className="mt-2 flex flex-wrap gap-1.5">
        {task.project_name && <span className="chip bg-cream/70 text-ink">{task.project_name}</span>}
        {impact && <span className="chip bg-sun text-ink">+{impact}</span>}
        {(task.skills || []).map((sk) => (
          <span key={sk} className="chip bg-cream/50 text-ink/70">{sk}</span>
        ))}
        <span className={`chip ${s.cls}`}>{s.label}</span>
      </div>
    </button>
  );
}