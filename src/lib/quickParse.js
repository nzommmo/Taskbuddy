import { parseISO, toISO } from "./dates";

const round2 = (n) => Math.round(n * 100) / 100;
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");

const DAY_NAMES =
  "sun|sunday|mon|monday|tue|tues|tuesday|wed|weds|wednesday|thu|thur|thurs|thursday|fri|friday|sat|saturday";
const DOW = {
  sun: 0, sunday: 0, mon: 1, monday: 1, tue: 2, tues: 2, tuesday: 2,
  wed: 3, weds: 3, wednesday: 3, thu: 4, thur: 4, thurs: 4, thursday: 4,
  fri: 5, friday: 5, sat: 6, saturday: 6,
};

// ---- remembered choices (last organization, project and hours) ----
const STORE = "taskbuddy_quickadd";
export function loadDefaults() {
  try {
    return JSON.parse(localStorage.getItem(STORE)) || {};
  } catch {
    return {};
  }
}
export function saveDefaults(d) {
  try {
    localStorage.setItem(STORE, JSON.stringify(d));
  } catch {
    /* storage can be unavailable; remembering is optional */
  }
}

// "@dot" matches "Dotsavvy"; "@gulf" matches "Gulf African Bank"
const findByName = (list, tag) => {
  const t = norm(tag);
  if (!t) return null;
  return list.find((x) => norm(x.name).startsWith(t)) || list.find((x) => norm(x.name).includes(t)) || null;
};

/**
 * "Fixed login bug 2h @acme #portal +debugging yesterday"
 * -> { title, org_id, project_id, hours, date, skills, unknownOrg, unknownProject }
 */
export function parseQuick(input, { orgs = [], projects = [], today = new Date() } = {}) {
  let s = ` ${input} `;
  const out = {
    title: "", org_id: null, project_id: null, hours: null, date: null,
    skills: [], unknownOrg: null, unknownProject: null,
  };

  // @organization  (use @"Gulf African" for names with spaces)
  s = s.replace(/(^|\s)@(?:"([^"]+)"|([\w-]+))/, (_, pre, q, w) => {
    const tag = q || w;
    const org = findByName(orgs, tag);
    if (org) out.org_id = org.id;
    else out.unknownOrg = tag;
    return pre;
  });

  // #project  (limited to the chosen organization when there is one)
  s = s.replace(/(^|\s)#(?:"([^"]+)"|([\w-]+))/, (_, pre, q, w) => {
    const tag = q || w;
    const pool = out.org_id ? projects.filter((p) => p.org_id === out.org_id) : projects;
    const project = findByName(pool, tag);
    if (project) {
      out.project_id = project.id;
      if (!out.org_id) out.org_id = project.org_id;
    } else out.unknownProject = tag;
    return pre;
  });

  // +skill  (+api-integration or +"email marketing")
  s = s.replace(/(^|\s)\+(?:"([^"]+)"|([A-Za-z0-9][\w-]*))/g, (_, pre, q, w) => {
    const name = (q || w).replace(/[-_]+/g, " ").trim().toLowerCase();
    if (name && !out.skills.includes(name)) out.skills.push(name);
    return pre;
  });

  // hours: 2h, 1.5h, 2 hrs, 90m, 1h30m
  const hoursRe = /\b(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)(?![a-z])(?:\s*(\d{1,2})\s*(?:minutes?|mins?|m)(?![a-z]))?/i;
  const minsRe = /\b(\d+)\s*(?:minutes?|mins?|m)(?![a-z])/i;
  let hit = s.match(hoursRe);
  if (hit) {
    out.hours = round2(Number(hit[1]) + (hit[2] ? Number(hit[2]) / 60 : 0));
    s = s.replace(hoursRe, " ");
  } else if ((hit = s.match(minsRe))) {
    out.hours = round2(Number(hit[1]) / 60);
    s = s.replace(minsRe, " ");
  }

  // date
  const base = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const shift = (n) => {
    const d = new Date(base);
    d.setDate(d.getDate() + n);
    return toISO(d);
  };
  const weekdayDate = (name, last) => {
    const back = (base.getDay() - DOW[name.toLowerCase()] + 7) % 7;
    return shift(-(last && back === 0 ? 7 : back));
  };

  if ((hit = s.match(/\b(\d{4}-\d{2}-\d{2})\b/)) && toISO(parseISO(hit[1])) === hit[1]) {
    out.date = hit[1];
    s = s.replace(hit[0], " ");
  } else if ((hit = s.match(/\b(today|yesterday|yday)\b/i))) {
    out.date = /today/i.test(hit[1]) ? shift(0) : shift(-1);
    s = s.replace(hit[0], " ");
  } else if ((hit = s.match(new RegExp(`\\b(on|last|this)\\s+(${DAY_NAMES})\\b`, "i")))) {
    out.date = weekdayDate(hit[2], hit[1].toLowerCase() === "last");
    s = s.replace(hit[0], " ");
  } else if ((hit = s.match(new RegExp(`^\\s*(${DAY_NAMES})\\s*:`, "i")))) {
    out.date = weekdayDate(hit[1], false);
    s = s.replace(hit[0], " ");
  }

  // title: whatever is left, tidied
  let title = s.replace(/\s+/g, " ").trim();
  title = title.replace(/^[\s:,\-–—]+/, "").replace(/[\s,\-–—]+$/, "");
  title = title.replace(/\s+(on|for|at|in|to|by)$/i, "");
  out.title = title.trim();
  return out;
}