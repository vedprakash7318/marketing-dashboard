export const DATE_PRESETS = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'last_7_days', label: 'Last 7 Days' },
  { id: 'last_30_days', label: 'Last 30 Days' },
  { id: 'this_week', label: 'This Week' },
  { id: 'last_week', label: 'Last Week' },
  { id: 'this_month', label: 'This Month' },
  { id: 'last_month', label: 'Last Month' },
  { id: 'last_3_months', label: 'Last 3 Months' },
  { id: 'last_6_months', label: 'Last 6 Months' },
  { id: 'this_year', label: 'This Year' },
  { id: 'last_year', label: 'Last Year' },
  { id: 'custom', label: 'Custom Date Range' },
];

export function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfDay(date) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function startOfWeek(date) {
  const d = startOfDay(date);
  const day = d.getDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  d.setDate(d.getDate() + diff);
  return d;
}

export function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0);
}

export function endOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
}

export function toISODateInput(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateInput(str, fallback) {
  if (!str) return fallback;
  const parts = str.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return fallback;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function differenceInDaysInclusive(start, end) {
  const s = startOfDay(start).getTime();
  const e = startOfDay(end).getTime();
  return Math.max(1, Math.round((e - s) / 86400000) + 1);
}

/**
 * Resolves a global date filter preset (or custom range) into:
 * - current: { start, end, label }
 * - previous: { start, end, label }
 * - dayCount: number
 */
export function resolveDateFilter(filter, referenceDate = new Date()) {
  const now = new Date(referenceDate);
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  let start;
  let end;
  let prevStart;
  let prevEnd;

  switch (filter.preset) {
    case 'today': {
      start = todayStart;
      end = todayEnd;
      prevStart = startOfDay(addDays(now, -1));
      prevEnd = endOfDay(addDays(now, -1));
      break;
    }
    case 'yesterday': {
      start = startOfDay(addDays(now, -1));
      end = endOfDay(addDays(now, -1));
      prevStart = startOfDay(addDays(now, -2));
      prevEnd = endOfDay(addDays(now, -2));
      break;
    }
    case 'last_7_days': {
      start = startOfDay(addDays(now, -6));
      end = todayEnd;
      prevEnd = endOfDay(addDays(start, -1));
      prevStart = startOfDay(addDays(prevEnd, -6));
      break;
    }
    case 'last_30_days': {
      start = startOfDay(addDays(now, -29));
      end = todayEnd;
      prevEnd = endOfDay(addDays(start, -1));
      prevStart = startOfDay(addDays(prevEnd, -29));
      break;
    }
    case 'this_week': {
      start = startOfWeek(now);
      end = todayEnd;
      const days = differenceInDaysInclusive(start, end);
      prevStart = startOfDay(addDays(start, -7));
      prevEnd = endOfDay(addDays(prevStart, days - 1));
      break;
    }
    case 'last_week': {
      const thisWeekStart = startOfWeek(now);
      start = startOfDay(addDays(thisWeekStart, -7));
      end = endOfDay(addDays(thisWeekStart, -1));
      prevStart = startOfDay(addDays(start, -7));
      prevEnd = endOfDay(addDays(end, -7));
      break;
    }
    case 'this_month': {
      start = startOfMonth(now);
      end = todayEnd;
      const days = differenceInDaysInclusive(start, end);
      const prevMonthAnchor = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      prevStart = startOfMonth(prevMonthAnchor);
      const prevMonthMaxEnd = endOfMonth(prevMonthAnchor);
      const candidateEnd = endOfDay(addDays(prevStart, days - 1));
      prevEnd = candidateEnd > prevMonthMaxEnd ? prevMonthMaxEnd : candidateEnd;
      break;
    }
    case 'last_month': {
      const prevMonthAnchor = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      start = startOfMonth(prevMonthAnchor);
      end = endOfMonth(prevMonthAnchor);
      const twoMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      prevStart = startOfMonth(twoMonthsAgo);
      prevEnd = endOfMonth(twoMonthsAgo);
      break;
    }
    case 'last_3_months': {
      start = startOfDay(new Date(now.getFullYear(), now.getMonth() - 3, now.getDate()));
      end = todayEnd;
      const days = differenceInDaysInclusive(start, end);
      prevEnd = endOfDay(addDays(start, -1));
      prevStart = startOfDay(addDays(prevEnd, -(days - 1)));
      break;
    }
    case 'last_6_months': {
      start = startOfDay(new Date(now.getFullYear(), now.getMonth() - 6, now.getDate()));
      end = todayEnd;
      const days = differenceInDaysInclusive(start, end);
      prevEnd = endOfDay(addDays(start, -1));
      prevStart = startOfDay(addDays(prevEnd, -(days - 1)));
      break;
    }
    case 'this_year': {
      start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      end = todayEnd;
      prevStart = new Date(now.getFullYear() - 1, 0, 1, 0, 0, 0, 0);
      const lastYearDay = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
      prevEnd = endOfDay(lastYearDay);
      break;
    }
    case 'last_year': {
      start = new Date(now.getFullYear() - 1, 0, 1, 0, 0, 0, 0);
      end = new Date(now.getFullYear() - 1, 11, 31, 23, 59, 59, 999);
      prevStart = new Date(now.getFullYear() - 2, 0, 1, 0, 0, 0, 0);
      prevEnd = new Date(now.getFullYear() - 2, 11, 31, 23, 59, 59, 999);
      break;
    }
    case 'custom': {
      const parsedStart = parseDateInput(filter.customStart, addDays(now, -29));
      const parsedEnd = parseDateInput(filter.customEnd, now);
      if (parsedStart <= parsedEnd) {
        start = startOfDay(parsedStart);
        end = endOfDay(parsedEnd);
      } else {
        start = startOfDay(parsedEnd);
        end = endOfDay(parsedStart);
      }
      const days = differenceInDaysInclusive(start, end);
      prevEnd = endOfDay(addDays(start, -1));
      prevStart = startOfDay(addDays(prevEnd, -(days - 1)));
      break;
    }
    default: {
      start = startOfDay(addDays(now, -29));
      end = todayEnd;
      prevEnd = endOfDay(addDays(start, -1));
      prevStart = startOfDay(addDays(prevEnd, -29));
    }
  }

  const presetMeta = DATE_PRESETS.find((p) => p.id === filter.preset) || DATE_PRESETS[3];

  return {
    preset: filter.preset,
    presetLabel: presetMeta.label,
    start,
    end,
    prevStart,
    prevEnd,
    dayCount: differenceInDaysInclusive(start, end),
  };
}

export function formatRangeDisplay(start, end) {
  const s = new Date(start);
  const e = new Date(end);
  const sameDay =
    s.getFullYear() === e.getFullYear() &&
    s.getMonth() === e.getMonth() &&
    s.getDate() === e.getDate();

  const fmtOpts = { month: 'short', day: 'numeric', year: 'numeric' };
  if (sameDay) {
    return s.toLocaleDateString('en-US', fmtOpts);
  }
  const sameYear = s.getFullYear() === e.getFullYear();
  if (sameYear) {
    return `${s.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${e.toLocaleDateString('en-US', fmtOpts)}`;
  }
  return `${s.toLocaleDateString('en-US', fmtOpts)} – ${e.toLocaleDateString('en-US', fmtOpts)}`;
}

/**
 * Picks a sensible default chart granularity based on the selected day count.
 */
export function getRecommendedGranularity(dayCount) {
  if (dayCount <= 35) return 'daily';
  if (dayCount <= 140) return 'weekly';
  if (dayCount <= 730) return 'monthly';
  return 'yearly';
}

/**
 * Builds continuous time buckets between start and end for:
 * 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly'
 */
export function buildTimeBuckets(start, end, granularity = 'daily') {
  const buckets = [];
  const s = startOfDay(start);
  const e = endOfDay(end);

  if (granularity === 'daily') {
    let cursor = new Date(s);
    while (cursor <= e) {
      const key = toISODateInput(cursor);
      buckets.push({
        key,
        label: cursor.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        fullLabel: cursor.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
        start: startOfDay(cursor),
        end: endOfDay(cursor),
      });
      cursor = addDays(cursor, 1);
    }
    return buckets;
  }

  if (granularity === 'weekly') {
    let cursor = startOfWeek(s);
    while (cursor <= e) {
      const weekEnd = endOfDay(addDays(cursor, 6));
      const key = toISODateInput(cursor);
      buckets.push({
        key,
        label: `Wk ${cursor.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`,
        fullLabel: `${cursor.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`,
        start: new Date(cursor),
        end: weekEnd,
      });
      cursor = addDays(cursor, 7);
    }
    return buckets;
  }

  if (granularity === 'monthly') {
    let cursor = new Date(s.getFullYear(), s.getMonth(), 1);
    while (cursor <= e) {
      const mEnd = endOfMonth(cursor);
      const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
      buckets.push({
        key,
        label: cursor.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
        fullLabel: cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        start: startOfMonth(cursor),
        end: mEnd,
      });
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
    }
    return buckets;
  }

  if (granularity === 'quarterly') {
    const startQ = Math.floor(s.getMonth() / 3);
    let cursor = new Date(s.getFullYear(), startQ * 3, 1);
    while (cursor <= e) {
      const qNum = Math.floor(cursor.getMonth() / 3) + 1;
      const qEnd = endOfMonth(new Date(cursor.getFullYear(), cursor.getMonth() + 2, 1));
      const key = `${cursor.getFullYear()}-Q${qNum}`;
      buckets.push({
        key,
        label: `Q${qNum} '${String(cursor.getFullYear()).slice(-2)}`,
        fullLabel: `Q${qNum} ${cursor.getFullYear()}`,
        start: new Date(cursor),
        end: qEnd,
      });
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 3, 1);
    }
    return buckets;
  }

  // yearly
  let year = s.getFullYear();
  const endYear = e.getFullYear();
  while (year <= endYear) {
    const yStart = new Date(year, 0, 1, 0, 0, 0, 0);
    const yEnd = new Date(year, 11, 31, 23, 59, 59, 999);
    buckets.push({
      key: String(year),
      label: String(year),
      fullLabel: `Year ${year}`,
      start: yStart,
      end: yEnd,
    });
    year += 1;
  }
  return buckets;
}

export function getBucketKeyForDate(date, granularity = 'daily') {
  const d = new Date(date);
  if (granularity === 'daily') return toISODateInput(d);
  if (granularity === 'weekly') return toISODateInput(startOfWeek(d));
  if (granularity === 'monthly') {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }
  if (granularity === 'quarterly') {
    const q = Math.floor(d.getMonth() / 3) + 1;
    return `${d.getFullYear()}-Q${q}`;
  }
  return String(d.getFullYear());
}
