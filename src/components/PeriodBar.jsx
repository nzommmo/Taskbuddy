import { ChevronLeft, ChevronRight } from "lucide-react";
import { rangeLabel, shiftAnchor } from "../lib/dates";

export default function PeriodBar({
  period, setPeriod, anchor, setAnchor,
  orgs, orgId, setOrgId,
  projects = [], projectId = "", setProjectId = () => {},
  periods = ["week", "month", "year"],
}) {
  const orgProjects = projects.filter((p) => String(p.org_id) === String(orgId));

  return (
    <div className="mb-5 flex flex-wrap items-center gap-3">
      <div className="flex rounded-full bg-sand p-1">
        {periods.map((p) => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={`cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium capitalize transition ${
              p === period ? "bg-ink text-cream" : "text-muted hover:text-ink"
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <button className="icon-btn" onClick={() => setAnchor(shiftAnchor(period, anchor, -1))}>
          <ChevronLeft size={18} />
        </button>
        <span className="min-w-44 rounded-full bg-sand px-4 py-2 text-center text-sm font-medium">
          {rangeLabel(period, anchor)}
        </span>
        <button className="icon-btn" onClick={() => setAnchor(shiftAnchor(period, anchor, 1))}>
          <ChevronRight size={18} />
        </button>
        <button className="btn" onClick={() => setAnchor(new Date())}>Today</button>
      </div>

      <select
        className="input !w-auto rounded-full bg-sand px-4"
        value={orgId}
        onChange={(e) => { setOrgId(e.target.value); setProjectId(""); }}
      >
        <option value="">All organisations</option>
        {orgs.map((o) => (
          <option key={o.id} value={o.id}>{o.name}</option>
        ))}
      </select>

      {orgId && orgProjects.length > 0 && (
        <select
          className="input !w-auto rounded-full bg-sand px-4"
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
        >
          <option value="">All projects</option>
          {orgProjects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
          <option value="none">No project</option>
        </select>
      )}
    </div>
  );
}