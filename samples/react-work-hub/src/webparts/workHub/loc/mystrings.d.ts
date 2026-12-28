declare interface IWorkHubWebPartStrings {
  // Property pane
  PropertyPaneDescription: string;
  DataGroupName: string;
  SiteUrlFieldLabel: string;
  SiteUrlFieldDescription: string;
  SiteUrlInvalid: string;
  TimesheetListFieldLabel: string;
  SupportListFieldLabel: string;
  InvoicesListFieldLabel: string;
  ListTitleRequired: string;
  DisplayGroupName: string;
  FullScreenFieldLabel: string;
  FullScreenOn: string;
  FullScreenOff: string;

  // Formatting
  DateLocale: string;
  HoursSuffix: string;

  // Shell
  AppName: string;
  LivePill: string;
  FooterLeft: string;
  FooterRight: string;
  LoadingLabel: string;
  GreetingMorning: string;
  GreetingAfternoon: string;
  GreetingEvening: string;
  SearchLabel: string;
  SearchPlaceholder: string;
  NavLabel: string;
  NavGroupMine: string;
  NavGroupSite: string;
  NavOverview: string;
  NavTimesheet: string;
  NavSupport: string;
  NavInvoices: string;
  NavSiteContents: string;
  NavEditPage: string;

  // Hero
  HeroKicker: string;
  HeroContextToday: string;
  HeroContextOnDay: string;
  HeroEmpty: string;
  HeroBarsLabel: string;

  // Support
  SupportKicker: string;
  SupportTotal: string;
  SupportAutoResolved: string;
  SupportEmpty: string;
  TagWithDate: string;

  // Invoices
  InvoicesKicker: string;
  InvoicesReceived: string;
  InvoicesApproved: string;
  InvoicesEmpty: string;
  InvoiceRow: string;
  InvoiceNoEur: string;
  TagInvalidVat: string;

  // What needs me
  NeedsKicker: string;
  NeedsTitleNone: string;
  NeedsTitleOne: string;
  NeedsTitleMany: string;
  NeedsItem: string;
  NeedsInvoiceOne: string;
  NeedsInvoiceMany: string;
  NeedsSupportOne: string;
  NeedsSupportMany: string;
  NeedsSupportDefaultOwner: string;
  NeedsTimesheetToday: string;
  NeedsTimesheetOnDay: string;
  NeedsTimesheetNone: string;
  TagToday: string;
  TagDue: string;
  TagOverdue: string;
  TagDone: string;
  TagToDo: string;
  NumberWords: string;

  // Errors
  ErrorTitle: string;
  ErrorListLine: string;
  ErrorHint: string;
}

declare module 'WorkHubWebPartStrings' {
  const strings: IWorkHubWebPartStrings;
  export = strings;
}
