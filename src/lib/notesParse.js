import { parseQuick } from "./quickParse";
import { toISO } from "./dates";

const DOW = {
  sun: 0, sunday: 0, mon: 1, monday: 1, tue: 2, tues: 2, tuesday: 2,
  wed: 3, weds: 3, wednesday: 3, thu: 4, thur: 4, thurs: 4, thursday: 4,
  fri: 5, friday: 5, sat: 6, saturday: 6,
};
const DAY = Object.keys(DOW).sort((a, b) => b.length - a.length).join("|");

// "Mon", "Mon:", "Monday - did x"  (a bare weekday inside a sentence is NOT a heading)
const WEEKDAY_HEAD = new RegExp(`^(${DAY})\\b\\s*(?:[:\\-–—]\\s*(.*))?$`, "i");
const RELATIVE_HEAD = /^(today|yesterday)\b\s*(?:[:\-–—]\s*(.*))?$/i;
const ISO_HEAD = /^(\d{4}-\d{2}-\d{2})\s*(?:[:\-–—]\s*(.*))?$/;

const mentions = (text, name) => {
  const n = String(name).trim().toLowerCase();
  return n.length >= 3 && text.toLowerCase().includes(n);
};

/**
 * Splits pasted notes into draft tasks without any AI.
 * One item per line (or separated by ;), with optional day headings such as "Mon:".
 */
export function parseNotesLocal(text, { orgs = [], projects = [], today = new Date() } = {}) {
  const base = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const shift = (n) => {
    const d = new Date(base);
    d.setDate(d.getDate() + n);
    return toISO(d);
  };

  let currentDate = shift(0);
  const rows = [];
  const byLongestName = (list) => [...list].sort((a, b) => b.name.length - a.name.length);

  for (const rawLine of String(text).split(/\r?\n/)) {
    // drop bullets and numbering
    let line = rawLine.replace(/^[\s>*•·\-–—]+/, "").replace(/^\d+[.)]\s+/, "").trim();
    if (!line) continue;

    // day headings update the date for the lines that follow
    let m;
    if ((m = line.match(ISO_HEAD))) {
      currentDate = m[1];
      line = (m[2] || "").trim();
    } else if ((m = line.match(RELATIVE_HEAD))) {
      currentDate = shift(m[1].toLowerCase() === "yesterday" ? -1 : 0);
      line = (m[2] || "").trim();
    } else if ((m = line.match(WEEKDAY_HEAD))) {
      const back = (base.getDay() - DOW[m[1].toLowerCase()] + 7) % 7;
      currentDate = shift(-back);
      line = (m[2] || "").trim();
    }
    if (!line) continue;

    // several items on one line: separated by ; or by a sentence break
    const items = line.split(/;|(?<=[.!?])\s+(?=[A-Z])/).map((s) => s.trim()).filter(Boolean);

    for (const item of items) {
      const p = parseQuick(item, { orgs, projects, today });
      const title = p.title.replace(/[.\s]+$/, "").trim();
      if (title.length < 3) continue;

      let org_id = p.org_id;
      let project_id = p.project_id;

      // plain-word mentions: "worked on Crystal Rivers" or "Dotsavvy standup"
      if (!project_id) {
        const pool = org_id ? projects.filter((x) => x.org_id === org_id) : projects;
        const found = byLongestName(pool).find((x) => mentions(item, x.name));
        if (found) {
          project_id = found.id;
          org_id = org_id ?? found.org_id;
        }
      }
      if (!org_id) {
        const found = byLongestName(orgs).find((o) => mentions(item, o.name));
        if (found) org_id = found.id;
      }

      rows.push({
        title: title.charAt(0).toUpperCase() + title.slice(1),
        date: p.date || currentDate,
        org_id: org_id ?? null,
        project_id: project_id ?? null,
        hours: p.hours || 0,
        description: null,
        outcome: null,
        skills: p.skills,
      });
      if (rows.length >= 30) return rows;
    }
  }
  return rows;
}