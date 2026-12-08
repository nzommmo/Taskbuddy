const round2 = (n) => Math.round(n * 100) / 100;

export const fmtImpact = (t) =>
  t.impact_value == null ? "" : `${t.impact_value}${t.impact_unit ? " " + t.impact_unit : ""}`;

export function summarize(tasks) {
  const hours = round2(tasks.reduce((s, t) => s + (t.hours || 0), 0));
  const done = tasks.filter((t) => t.status === "done").length;
  const activeDays = new Set(tasks.map((t) => t.date)).size;

  const skillMap = {};
  const impactMap = {};
  const projectMap = {};

  tasks.forEach((t) => {
    // a task with two skills counts its hours toward both
    (t.skills || []).forEach((s) => {
      const k = s.toLowerCase();
      skillMap[k] ??= { skill: s, hours: 0, tasks: 0 };
      skillMap[k].hours += t.hours || 0;
      skillMap[k].tasks += 1;
    });

    if (t.impact_value != null) {
      const unit = (t.impact_unit || "").trim();
      const k = unit.toLowerCase();
      impactMap[k] ??= { unit, total: 0, count: 0 };
      impactMap[k].total += t.impact_value;
      impactMap[k].count += 1;
    }

    const pk = `${t.org_id}-${t.project_id ?? "none"}`;
    projectMap[pk] ??= {
      key: pk,
      name: t.project_name || "No project",
      org: t.org_name,
      color: t.org_color,
      hours: 0,
      count: 0,
      done: 0,
    };
    projectMap[pk].hours += t.hours || 0;
    projectMap[pk].count += 1;
    if (t.status === "done") projectMap[pk].done += 1;
  });

  const skills = Object.values(skillMap)
    .map((s) => ({ ...s, hours: round2(s.hours) }))
    .sort((a, b) => b.hours - a.hours || b.tasks - a.tasks);
  const impact = Object.values(impactMap)
    .map((i) => ({ ...i, total: round2(i.total) }))
    .sort((a, b) => b.count - a.count);
  const projects = Object.values(projectMap)
    .map((p) => ({ ...p, hours: round2(p.hours) }))
    .sort((a, b) => b.hours - a.hours || b.count - a.count);

  // measurable wins first, then bigger pieces of work
  const highlights = tasks
    .filter((t) => t.outcome || t.impact_value != null)
    .sort(
      (a, b) =>
        (b.impact_value != null) - (a.impact_value != null) ||
        (b.hours || 0) - (a.hours || 0) ||
        b.date.localeCompare(a.date)
    );

  return { hours, count: tasks.length, done, activeDays, skills, impact, projects, highlights };
}