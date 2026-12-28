import type { IInvoice, ISupportRequest, ITimesheetEntry, TagTone } from '../models/IWorkHubData';

/** Local calendar day of a date, as yyyy-mm-dd. */
export function dayKey(d: Date): string {
  const m: number = d.getMonth() + 1;
  const day: number = d.getDate();
  return `${d.getFullYear()}-${m < 10 ? '0' : ''}${m}-${day < 10 ? '0' : ''}${day}`;
}

export interface IProjectHours {
  name: string;
  hours: number;
}

export interface IDaySummary {
  date: Date;
  total: number;
  projects: IProjectHours[];
}

/**
 * Hours for the most recent WorkDate in the list, grouped by ProjectName
 * (largest first, then by name). Undefined when no row has a WorkDate.
 */
export function summariseLatestDay(entries: ITimesheetEntry[]): IDaySummary | undefined {
  let latest: Date | undefined;
  for (const e of entries) {
    if (e.workDate && (!latest || dayKey(e.workDate) > dayKey(latest))) {
      latest = e.workDate;
    }
  }
  if (!latest) {
    return undefined;
  }
  const key: string = dayKey(latest);
  const byProject: Map<string, number> = new Map();
  let total: number = 0;
  for (const e of entries) {
    if (e.workDate && dayKey(e.workDate) === key) {
      const name: string = e.projectName || '—';
      byProject.set(name, (byProject.get(name) ?? 0) + e.hours);
      total += e.hours;
    }
  }
  const projects: IProjectHours[] = Array.from(byProject, ([name, hours]) => ({ name, hours }));
  projects.sort((a, b) => b.hours - a.hours || a.name.localeCompare(b.name));
  return { date: latest, total, projects };
}

function norm(s: string): string {
  return s.trim().toLowerCase();
}

/** Green for Auto-resolved / Done, amber for Assigned, grey otherwise. */
export function supportTone(status: string): TagTone {
  const s: string = norm(status);
  if (s === 'auto-resolved' || s === 'done' || s === 'resolved' || s === 'closed') {
    return 'ok';
  }
  if (s === 'assigned') {
    return 'warn';
  }
  return 'mute';
}

/** Green for Approved, red tint for rejected / invalid / duplicate, grey for Error and anything else. */
export function invoiceTone(status: string): TagTone {
  const s: string = norm(status);
  if (s === 'approved') {
    return 'ok';
  }
  if (s.indexOf('rejected') === 0 || s.indexOf('invalid') !== -1 || s === 'duplicate') {
    return 'red';
  }
  return 'mute';
}

export function isAutoResolved(r: ISupportRequest): boolean {
  return norm(r.status) === 'auto-resolved';
}

export function isAssigned(r: ISupportRequest): boolean {
  return norm(r.status) === 'assigned';
}

export function isApproved(inv: IInvoice): boolean {
  return norm(inv.status) === 'approved';
}

/** Invoices that need a person: status Error or "VAT check unavailable". */
export function needsReview(inv: IInvoice): boolean {
  const s: string = norm(inv.status);
  return s === 'error' || s === 'vat check unavailable';
}

/** Amount in EUR: AmountEUR, or the invoice amount when it is already in EUR. */
export function amountInEur(inv: IInvoice): number | undefined {
  if (inv.amountEur !== undefined) {
    return inv.amountEur;
  }
  return norm(inv.currency) === 'eur' ? inv.amount : undefined;
}

function newestFirst<T extends { created: Date | undefined; id: number }>(a: T, b: T): number {
  const ta: number = a.created ? a.created.getTime() : 0;
  const tb: number = b.created ? b.created.getTime() : 0;
  return tb - ta || b.id - a.id;
}

/** The most recent support requests (by Created, then ID). */
export function recentSupport(requests: ISupportRequest[], max: number): ISupportRequest[] {
  return requests.slice().sort(newestFirst).slice(0, max);
}

/** Assigned requests, earliest due date first. */
export function assignedRequests(requests: ISupportRequest[]): ISupportRequest[] {
  return requests.filter(isAssigned).sort((a, b) => {
    const da: number = a.dueBy ? a.dueBy.getTime() : Number.MAX_VALUE;
    const db: number = b.dueBy ? b.dueBy.getTime() : Number.MAX_VALUE;
    return da - db;
  });
}

const TONE_ORDER: TagTone[] = ['ok', 'red', 'mute', 'warn'];

/**
 * Invoices for the card: the newest invoice of each outcome (approved, rejected / invalid,
 * error / other), in that order, then the newest remaining ones until `max`.
 */
export function pickInvoices(invoices: IInvoice[], max: number): IInvoice[] {
  const sorted: IInvoice[] = invoices.slice().sort(newestFirst);
  const picked: IInvoice[] = [];
  for (const tone of TONE_ORDER) {
    const first: IInvoice | undefined = sorted.find((inv) => invoiceTone(inv.status) === tone);
    if (first && picked.length < max) {
      picked.push(first);
    }
  }
  for (const inv of sorted) {
    if (picked.length >= max) {
      break;
    }
    if (picked.indexOf(inv) === -1) {
      picked.push(inv);
    }
  }
  return picked;
}
