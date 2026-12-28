import type {
  FunctionAppStatus,
  IAuditQuery,
  IPermissionFilters,
} from "@spfx-permission-audit/audit-core";

export type AuditView = "permissions" | "applications" | "functions";

/** "overview" shows the summary tiles or the requested item instead of the whole app. */
export type AuditVariant = "workspace" | "overview";

/** Initial view, searches and filters, for example from a Copilot request. */
export interface IAuditInitialState {
  view?: AuditView;
  permissionSearch?: string;
  permissionFilters?: Partial<IPermissionFilters>;
  applicationSearch?: string;
  functionSearch?: string;
  functionStatus?: FunctionAppStatus;
  /** Opens the details of the single item this query matches once the audit loads. */
  focus?: IAuditQuery;
}
