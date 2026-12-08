const pad = (n) => String(n).padStart(2, "0");

export const toISO = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const parseISO = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const todayISO = () => toISO(new Date());

export function getRange(period, anchor) {
  const y = anchor.getFullYear();
  const m = anchor.getMonth();
  if (period === "week") {
    const offset = (anchor.getDay() + 6) % 7; // week starts Monday
    const start = new Date(y, m, anchor.getDate() - offset);
    const end = new Date(y, m, anchor.getDate() - offset + 6);
    return { from: toISO(start), to: toISO(end) };
  }
  if (period === "month") {
    return { from: toISO(new Date(y, m, 1)), to: toISO(new Date(y, m + 1, 0)) };
  }
  if (period === "quarter") {
    const q = Math.floor(m / 3) * 3;
    return { from: toISO(new Date(y, q, 1)), to: toISO(new Date(y, q + 3, 0)) };
  }
  return { from: `${y}-01-01`, to: `${y}-12-31` };
}

export function shiftAnchor(period, anchor, dir) {
  const d = new Date(anchor);
  if (period === "week") {
    d.setDate(d.getDate() + 7 * dir);
  } else if (period === "month") {
    d.setDate(1);
    d.setMonth(d.getMonth() + dir);
  } else if (period === "quarter") {
    d.setDate(1);
    d.setMonth(d.getMonth() + 3 * dir);
  } else {
    d.setDate(1);
    d.setFullYear(d.getFullYear() + dir);
  }
  return d;
}

export function rangeLabel(period, anchor) {
  if (period === "year") return String(anchor.getFullYear());
  if (period === "quarter")
    return `Q${Math.floor(anchor.getMonth() / 3) + 1} ${anchor.getFullYear()}`;
  if (period === "month")
    return anchor.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const { from, to } = getRange("week", anchor);
  const opt = { day: "numeric", month: "short" };
  return `${parseISO(from).toLocaleDateString(undefined, opt)} – ${parseISO(
    to
  ).toLocaleDateString(undefined, { ...opt, year: "numeric" })}`;
}

export function eachDay(from, to) {
  const out = [];
  for (let d = parseISO(from); toISO(d) <= to; d.setDate(d.getDate() + 1)) {
    out.push(toISO(d));
  }
  return out;
}

export const isWeekend = (iso) => [0, 6].includes(parseISO(iso).getDay());

export const fmtDate = (iso) =>
  parseISO(iso).toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
  });