import { todayISO } from "./dates";

// An organization with an end date on or before today counts as left.
export const isLeft = (org, today = todayISO()) => !!org.end_date && org.end_date <= today;