import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { addDays, toDateStr, parseDate, mondayDow, DAY_FULL } from './dateUtils';

function esc(val) {
  const s = String(val ?? '');
  return s.includes(',') || s.includes('"') || s.includes('\n')
    ? `"${s.replace(/"/g, '""')}"`
    : s;
}

function row(...cols) {
  return cols.map(esc).join(',');
}

/**
 * Build the full CSV string for a date range.
 * Columns: Member, Email, Chore, Day, Date, Status
 * Includes a summary block at the top.
 */
export function buildCsv({ members, chores, completions, fromStr, toStr }) {
  const from = parseDate(fromStr);
  const to   = parseDate(toStr);

  // All dates in range
  const dates = [];
  let cur = new Date(from);
  while (cur <= to) {
    dates.push(toDateStr(cur));
    cur = addDays(cur, 1);
  }

  const lines = [];

  // ── Summary section ──────────────────────────────────────────────────────
  lines.push(row('SUMMARY', `${fromStr} to ${toStr}`));
  lines.push(row('Member', 'Email', 'Total Assigned', 'Completed', 'Missed', 'Completion %'));

  members.forEach(member => {
    const memberChores = chores.filter(c => (c.assignees || []).includes(member.id));
    let completed = 0, total = 0;

    memberChores.forEach(chore => {
      dates.forEach(dateStr => {
        if (mondayDow(parseDate(dateStr)) === chore.dayOfWeek) {
          total++;
          if (completions[`${chore.id}-${dateStr}`]) completed++;
        }
      });
    });

    const pct = total > 0 ? Math.round((completed / total) * 100) + '%' : 'N/A';
    lines.push(row(member.name, member.email || '', total, completed, total - completed, pct));
  });

  lines.push('');

  // ── Detail section ───────────────────────────────────────────────────────
  lines.push(row('DETAIL'));
  lines.push(row('Member', 'Email', 'Chore', 'Day', 'Date', 'Status'));

  members.forEach(member => {
    const memberChores = chores.filter(c => (c.assignees || []).includes(member.id));

    if (memberChores.length === 0) {
      lines.push(row(member.name, member.email || '', '(no chores assigned)', '', '', ''));
      return;
    }

    memberChores.forEach(chore => {
      dates.forEach(dateStr => {
        if (mondayDow(parseDate(dateStr)) === chore.dayOfWeek) {
          const done   = !!completions[`${chore.id}-${dateStr}`];
          const status = done ? 'Completed' : 'Missed';
          lines.push(row(member.name, member.email || '', chore.title, DAY_FULL[chore.dayOfWeek], dateStr, status));
        }
      });
    });
  });

  return lines.join('\n');
}

/** Write CSV to cache and open the share sheet. */
export async function exportCsv(csvContent, filename) {
  const path = `${FileSystem.cacheDirectory}${filename}`;
  await FileSystem.writeAsStringAsync(path, csvContent, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  const available = await Sharing.isAvailableAsync();
  if (!available) throw new Error('Sharing is not available on this device.');

  await Sharing.shareAsync(path, {
    mimeType: 'text/csv',
    dialogTitle: 'Export Chore Report',
    UTI: 'public.comma-separated-values-text',
  });
}
