import type { SPFI } from '@pnp/sp';
import '@pnp/sp/webs';
import '@pnp/sp/lists';
import '@pnp/sp/items';
import '@pnp/sp/navigation';
import '@pnp/sp/profiles';
import type {
  IInvoice,
  IListFailure,
  INavLink,
  IShellData,
  ISupportRequest,
  ITimesheetEntry,
  IWorkHubData,
  IWorkHubLists
} from '../models/IWorkHubData';

const PAGE_SIZE: number = 500;

const TIMESHEET_FIELDS: string[] = ['Id', 'Title', 'WorkDate', 'ProjectName', 'Hours', 'EntrySource'];
const SUPPORT_FIELDS: string[] = ['Id', 'Created', 'Title', 'RequestCategory', 'RequestStatus', 'SupportOwner', 'DueBy', 'SolutionUsed'];
const INVOICE_FIELDS: string[] = ['Id', 'Created', 'Title', 'InvoiceAmount', 'InvoiceCurrency', 'AmountEUR', 'VatCheck', 'InvoiceStatus'];

type Row = Record<string, unknown>;

/** Thrown when one or more lists cannot be read. Carries which lists failed. */
export class WorkHubLoadError extends Error {
  public readonly failures: IListFailure[];

  public constructor(failures: IListFailure[]) {
    super(failures.map((f) => `${f.listTitle}: ${f.message}`).join('; '));
    // Keep instanceof working when TypeScript compiles the subclass of Error to ES5.
    Object.setPrototypeOf(this, WorkHubLoadError.prototype);
    this.failures = failures;
  }
}

/** Reads the three lists with PnPjs. The web part creates the SPFI instance with the SPFx behavior. */
export class WorkHubService {
  private readonly _sp: SPFI;

  public constructor(sp: SPFI) {
    this._sp = sp;
  }

  public async load(lists: IWorkHubLists): Promise<IWorkHubData> {
    // Read the three lists in parallel and keep every failure, so the error card can name each list that failed.
    const failures: IListFailure[] = [];
    const settle = (listTitle: string, fields: string[]): Promise<Row[]> =>
      this._getAll(listTitle, fields).catch(async (err: unknown) => {
        failures.push({ listTitle, message: await readError(err) });
        return [];
      });

    const [timesheet, support, invoices] = await Promise.all([
      settle(lists.timesheet, TIMESHEET_FIELDS),
      settle(lists.support, SUPPORT_FIELDS),
      settle(lists.invoices, INVOICE_FIELDS)
    ]);
    if (failures.length > 0) {
      throw new WorkHubLoadError(failures);
    }

    return {
      timesheet: timesheet.map(toTimesheetEntry),
      support: support.map(toSupportRequest),
      invoices: invoices.map(toInvoice)
    };
  }

  /**
   * Site navigation (Quick Launch), the default view URL of each list and whether the user has a profile photo,
   * for the side menu and the header. Never throws: the shell falls back to what it can read.
   */
  public async loadShell(lists: IWorkHubLists): Promise<IShellData> {
    const web = this._sp.web;
    const listUrl = (title: string): Promise<string | undefined> =>
      web.lists
        .getByTitle(title)
        .select('DefaultViewUrl')<Row>()
        .then((r) => text(r.DefaultViewUrl) || undefined)
        .catch(() => undefined);
    const quickLaunch: Promise<INavLink[]> = web.navigation.quicklaunch
      .select('Title', 'Url')<Row[]>()
      .then((nodes) => nodes.map((n) => ({ title: text(n.Title), url: text(n.Url) })).filter((n) => n.title && n.url))
      .catch(() => []);
    const hasPhoto: Promise<boolean> = this._sp.profiles.myProperties
      .select('PictureUrl')<Row>()
      .then((r) => text(r.PictureUrl) !== '')
      .catch(() => false);
    const [nav, timesheet, support, invoices, photo] = await Promise.all([
      quickLaunch,
      listUrl(lists.timesheet),
      listUrl(lists.support),
      listUrl(lists.invoices),
      hasPhoto
    ]);
    return { quickLaunch: nav, listUrls: { timesheet, support, invoices }, hasPhoto: photo };
  }

  /** Reads every item of a list with the PnPjs async iterator, which follows the paging links page by page. */
  private async _getAll(listTitle: string, fields: string[]): Promise<Row[]> {
    const items = this._sp.web.lists.getByTitle(listTitle).items.select(...fields).top(PAGE_SIZE);
    const rows: Row[] = [];
    for await (const page of items) {
      rows.push(...(page as Row[]));
    }
    return rows;
  }
}

/** Turns a PnPjs HttpRequestError into "404 List 'X' does not exist…", or falls back to the error text. */
async function readError(err: unknown): Promise<string> {
  const httpError = err as { isHttpRequestError?: boolean; status?: number; statusText?: string; response?: Response };
  if (httpError?.isHttpRequestError && httpError.response) {
    try {
      type ODataError = { message?: { value?: string } | string };
      const body = (await httpError.response.clone().json()) as { 'odata.error'?: ODataError; error?: ODataError };
      const raw = (body['odata.error'] || body.error)?.message;
      const message: string | undefined = typeof raw === 'string' ? raw : raw?.value;
      if (message) {
        return `${httpError.status} ${message}`;
      }
    } catch {
      // The body was not JSON; fall back to the status line.
    }
    return `${httpError.status} ${httpError.statusText || ''}`.trim();
  }
  return err instanceof Error ? err.message : String(err);
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function num(value: unknown): number | undefined {
  if (typeof value === 'number' && isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim() !== '' && isFinite(Number(value))) {
    return Number(value);
  }
  return undefined;
}

function date(value: unknown): Date | undefined {
  if (typeof value !== 'string' || value === '') {
    return undefined;
  }
  const d: Date = new Date(value);
  return isNaN(d.getTime()) ? undefined : d;
}

function toTimesheetEntry(r: Row): ITimesheetEntry {
  return {
    id: num(r.Id) ?? 0,
    title: text(r.Title),
    workDate: date(r.WorkDate),
    projectName: text(r.ProjectName),
    hours: num(r.Hours) ?? 0,
    entrySource: text(r.EntrySource)
  };
}

function toSupportRequest(r: Row): ISupportRequest {
  return {
    id: num(r.Id) ?? 0,
    title: text(r.Title),
    category: text(r.RequestCategory),
    status: text(r.RequestStatus),
    owner: text(r.SupportOwner),
    dueBy: date(r.DueBy),
    solutionUsed: text(r.SolutionUsed),
    created: date(r.Created)
  };
}

function toInvoice(r: Row): IInvoice {
  return {
    id: num(r.Id) ?? 0,
    title: text(r.Title),
    amount: num(r.InvoiceAmount),
    currency: text(r.InvoiceCurrency),
    amountEur: num(r.AmountEUR),
    vatCheck: text(r.VatCheck),
    status: text(r.InvoiceStatus),
    created: date(r.Created)
  };
}
