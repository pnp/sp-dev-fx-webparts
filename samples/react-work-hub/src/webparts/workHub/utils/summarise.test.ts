import type { IInvoice, ISupportRequest, ITimesheetEntry } from '../models/IWorkHubData';
import {
  amountInEur,
  assignedRequests,
  invoiceTone,
  needsReview,
  pickInvoices,
  recentSupport,
  summariseLatestDay,
  supportTone
} from './summarise';
import { formatDayRange } from './format';

// Fixtures mirror the sample items that scripts/provision-lists.mjs creates, with fixed dates so the tests are repeatable.
const d = (s: string): Date => new Date(s);

const timesheet: ITimesheetEntry[] = [
  { id: 1, title: 'Alpha - sprint review', workDate: d('2026-12-08T08:00:00Z'), projectName: 'ALPHA', hours: 1.5, entrySource: 'Calendar' },
  { id: 2, title: 'Beta - Copilot workshop', workDate: d('2026-12-08T08:00:00Z'), projectName: 'BETA', hours: 2, entrySource: 'Calendar' },
  { id: 3, title: 'Team weekly sync', workDate: d('2026-12-08T08:00:00Z'), projectName: 'INTERNAL', hours: 1, entrySource: 'Calendar' },
  { id: 4, title: 'Typed in Teams', workDate: d('2026-12-08T08:00:00Z'), projectName: 'GAMMA', hours: 2, entrySource: 'Typed' },
  { id: 5, title: 'Typed in Teams', workDate: d('2026-12-08T08:00:00Z'), projectName: 'ALPHA', hours: 1.5, entrySource: 'Typed' }
];

const support: ISupportRequest[] = [
  { id: 1, title: 'Forgot my password after the holidays', category: 'Access', status: 'Auto-resolved', owner: '', dueBy: undefined, solutionUsed: 'password', created: d('2026-12-07T14:11:27Z') },
  { id: 2, title: 'Laptop screen flickering', category: 'Hardware', status: 'Assigned', owner: 'Workplace team', dueBy: d('2026-12-09T08:00:00Z'), solutionUsed: '', created: d('2026-12-07T14:11:28Z') },
  { id: 6, title: 'I forgot my password', category: 'Access', status: 'Auto-resolved', owner: '', dueBy: undefined, solutionUsed: 'password', created: d('2026-12-08T10:30:46Z') },
  { id: 7, title: 'Docking station stopped charging', category: 'Hardware', status: 'Assigned', owner: 'Workplace team', dueBy: d('2026-12-10T08:00:00Z'), solutionUsed: '', created: d('2026-12-08T10:31:20Z') }
];

const inv = (id: number, title: string, amount: number, currency: string, amountEur: number | undefined, vatCheck: string, status: string, created: string): IInvoice =>
  ({ id, title, amount, currency, amountEur, vatCheck, status, created: d(created) });

const invoices: IInvoice[] = [
  inv(1, 'INV-1001', 1250, 'EUR', 1250, 'VALID', 'Approved', '2026-12-07T14:50:58Z'),
  inv(2, 'INV-1002', 4300, 'USD', 3981.11, 'VALID', 'Rejected', '2026-12-07T14:50:58Z'),
  inv(3, 'INV-1003', 980, 'GBP', 1174.88, 'INVALID', 'Rejected - invalid VAT', '2026-12-07T14:50:58Z'),
  inv(4, 'INV-1001', 1250, 'EUR', 1250, 'VALID', 'Duplicate', '2026-12-07T14:52:31Z'),
  inv(6, 'INV-1005', 300, 'EUR', 300, 'INVALID_INPUT', 'Rejected - invalid VAT', '2026-12-07T15:02:26Z'),
  inv(8, 'INV-1006', 150, 'EUR', undefined, '', 'Error', '2026-12-07T15:06:54Z')
];

describe('timesheet', () => {
  it('totals the latest day and groups by project', () => {
    const day = summariseLatestDay(timesheet)!;
    expect(day.total).toBe(8);
    expect(day.projects).toEqual([
      { name: 'ALPHA', hours: 3 },
      { name: 'BETA', hours: 2 },
      { name: 'GAMMA', hours: 2 },
      { name: 'INTERNAL', hours: 1 }
    ]);
  });

  it('handles an empty list', () => {
    expect(summariseLatestDay([])).toBeUndefined();
  });
});

describe('support requests', () => {
  it('counts and orders the most recent three', () => {
    expect(support.filter((r) => supportTone(r.status) === 'ok').length).toBe(2);
    expect(recentSupport(support, 3).map((r) => r.id)).toEqual([7, 6, 2]);
    expect(assignedRequests(support).map((r) => r.id)).toEqual([2, 7]);
  });
});

describe('invoices', () => {
  it('maps statuses to tag tones', () => {
    expect(invoiceTone('Approved')).toBe('ok');
    expect(invoiceTone('Rejected - invalid VAT')).toBe('red');
    expect(invoiceTone('Duplicate')).toBe('red');
    expect(invoiceTone('Error')).toBe('mute');
    expect(invoiceTone('VAT check unavailable')).toBe('mute');
  });

  it('uses the invoice amount when AmountEUR is empty and the currency is EUR', () => {
    expect(amountInEur(invoices[5])).toBe(150);
    expect(amountInEur(inv(9, 'X', 10, 'USD', undefined, '', 'Error', '2026-12-07T00:00:00Z'))).toBeUndefined();
  });

  it('picks one invoice per outcome and flags the ones to review', () => {
    expect(pickInvoices(invoices, 3).map((i) => i.title)).toEqual(['INV-1001', 'INV-1005', 'INV-1006']);
    expect(invoices.filter(needsReview).map((i) => i.title)).toEqual(['INV-1006']);
    expect(pickInvoices([], 3)).toEqual([]);
  });
});

describe('format', () => {
  it('formats a due-date range in one month', () => {
    expect(formatDayRange([d('2026-12-10T08:00:00Z'), d('2026-12-09T08:00:00Z')], 'en-GB')).toBe('9–10 Dec');
  });
});
