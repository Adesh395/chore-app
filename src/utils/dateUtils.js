export const DAY_NAMES  = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const DAY_FULL   = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const MONTH_ABBR = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

/** Returns the Monday of the week containing `date`. */
export function getWeekStart(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay(); // 0 = Sun
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

export function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

/** Returns a local YYYY-MM-DD string (not UTC). */
export function toDateStr(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Parse YYYY-MM-DD safely in local time. */
export function parseDate(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function isValidDateStr(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const d = parseDate(str);
  return !isNaN(d.getTime());
}

export function formatWeekLabel(ws) {
  const we   = addDays(ws, 6);
  const opts = { month: 'short', day: 'numeric' };
  const s    = ws.toLocaleDateString('en-US', opts);
  const e    = we.toLocaleDateString('en-US', { ...opts, year: 'numeric' });
  return `${s} \u2013 ${e}`;
}

/**
 * Given a JS Date, return its 0-based Monday-indexed day-of-week
 * (0 = Mon … 6 = Sun), matching our chore.dayOfWeek field.
 */
export function mondayDow(date) {
  const day = date.getDay(); // 0 = Sun
  return day === 0 ? 6 : day - 1;
}
