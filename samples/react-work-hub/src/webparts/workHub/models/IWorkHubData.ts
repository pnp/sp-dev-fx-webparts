/** One row of the timesheet list. */
export interface ITimesheetEntry {
  id: number;
  title: string;
  workDate: Date | undefined;
  projectName: string;
  hours: number;
  entrySource: string;
}

/** One row of the support requests list. */
export interface ISupportRequest {
  id: number;
  title: string;
  category: string;
  status: string;
  owner: string;
  dueBy: Date | undefined;
  solutionUsed: string;
  created: Date | undefined;
}

/** One row of the invoices list. */
export interface IInvoice {
  id: number;
  title: string;
  amount: number | undefined;
  currency: string;
  amountEur: number | undefined;
  vatCheck: string;
  status: string;
  created: Date | undefined;
}

export interface IWorkHubData {
  timesheet: ITimesheetEntry[];
  support: ISupportRequest[];
  invoices: IInvoice[];
}

/** The three list titles the web part reads, as configured in the property pane. */
export interface IWorkHubLists {
  timesheet: string;
  support: string;
  invoices: string;
}

/** A list that could not be read, with the reason returned by SharePoint. */
export interface IListFailure {
  listTitle: string;
  message: string;
}

/** Colour family of a status tag. */
export type TagTone = 'ok' | 'warn' | 'red' | 'mute';

/** A link in the custom side menu. */
export interface INavLink {
  title: string;
  url: string;
}

/** SharePoint context the custom shell needs: site navigation and the lists' own pages. */
export interface IShellData {
  quickLaunch: INavLink[];
  listUrls: { timesheet?: string; support?: string; invoices?: string };
  /** True when the signed-in user has a profile photo (otherwise the avatar shows initials). */
  hasPhoto: boolean;
}
