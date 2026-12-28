/** Replaces {0}, {1}… in a localised string. */
export function fill(template: string, ...args: Array<string | number>): string {
  return template.replace(/\{(\d+)\}/g, (match: string, i: string) => {
    const value: string | number | undefined = args[Number(i)];
    return value === undefined ? match : String(value);
  });
}

/** "Tue 8 Dec" style (weekday, day, month), in the given locale. */
export function formatDay(d: Date, locale: string): string {
  return d.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' });
}

/** "9 Dec" style (day, month), in the given locale. */
export function formatDayMonth(d: Date, locale: string): string {
  return d.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
}

/** "9–10 Dec" for dates in the same month, "30 Nov – 2 Dec" otherwise, "9 Dec" for one day. */
export function formatDayRange(dates: Date[], locale: string): string {
  if (dates.length === 0) {
    return '';
  }
  const sorted: Date[] = dates.slice().sort((a, b) => a.getTime() - b.getTime());
  const first: Date = sorted[0];
  const last: Date = sorted[sorted.length - 1];
  if (first.toDateString() === last.toDateString()) {
    return formatDayMonth(first, locale);
  }
  if (first.getMonth() === last.getMonth() && first.getFullYear() === last.getFullYear()) {
    return `${first.getDate()}–${formatDayMonth(last, locale)}`;
  }
  return `${formatDayMonth(first, locale)} – ${formatDayMonth(last, locale)}`;
}

export function formatNumber(n: number, decimals: number, locale: string): string {
  return n.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}
