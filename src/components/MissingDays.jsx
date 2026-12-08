import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarX, Plus } from "lucide-react";
import { api, qs } from "../lib/api";
import { fmtDate, todayISO } from "../lib/dates";
import { useQuickAdd } from "../context/QuickAddContext";

export default function MissingDays() {
  const { open } = useQuickAdd();
  const [days, setDays] = useState([]);
  const [all, setAll] = useState(false);

  useEffect(() => {
    api
      .get("/api/gaps" + qs({ today: todayISO(), days: 14 }))
      .then((r) => setDays(r.days))
      .catch(() => {});
  }, []);

  if (!days.length) return null;
  const shown = all ? days : days.slice(0, 7);

  return (
    <div className="card no-print mb-5">
      <div className="mb-3 flex items-start gap-3">
        <CalendarX size={20} className="mt-0.5 shrink-0" />
        <div>
          <strong className="font-semibold">
            {days.length} weekday{days.length !== 1 && "s"} with nothing logged
          </strong>
          <p className="text-xs text-muted">
            In the last two weeks. Tap a day to add work to it.{" "}
            <Link to="/leave" className="underline">Were you off? Record leave</Link>
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {shown.map((d) => (
          <button key={d} onClick={() => open({ date: d })} className="btn !py-1.5">
            {fmtDate(d)} <Plus size={14} />
          </button>
        ))}
        {!all && days.length > 7 && (
          <button className="btn !border-transparent !bg-transparent underline" onClick={() => setAll(true)}>
            Show all {days.length}
          </button>
        )}
      </div>
    </div>
  );
}