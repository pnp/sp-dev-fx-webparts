import type * as React from "react";
import type {
  Classification,
  ConsentScope,
  FunctionAppStatus,
  IAppPackage,
  IAuditDataSource,
  IAuditSnapshot,
  IFunctionAppRow,
  IFunctionAppScan,
  IPermissionFilters,
  IPermissionRow,
  IServicePrincipalInfo,
  Risk,
  SpfxClientAccess,
} from "./Audit";
import type { IAuditQuery } from "@spfx-permission-audit/audit-core";
import type { AuditVariant, AuditView } from "./State";
import type { IAppLayoutOptions, IAuditSnapshotState } from "./Hooks";

export interface IAppPackageCardProps {
  app: IAppPackage;
  onOpen: (app: IAppPackage) => void;
}

export interface IApplicationDrawerProps {
  app?: IAppPackage;
  permissions: readonly IPermissionRow[];
  formatDate: (value: Date | string) => string;
  onClose: () => void;
  onOpenPermission: (permission: IPermissionRow) => void;
}

export interface IApplicationDetailsProps
  extends Omit<IApplicationDrawerProps, "app" | "onClose"> {
  app: IAppPackage;
}

export interface IApplicationsViewProps {
  snapshot: IAuditSnapshot;
  loading: boolean;
  compact: boolean;
  formatDate: (value: Date | string) => string;
  onRefresh: () => void;
  onOpenPermission: (permission: IPermissionRow) => void;
  requestedApp?: IAppPackage;
  onRequestedAppHandled: () => void;
}

export interface IAuditNavigationProps {
  id: string;
  open: boolean;
  compact: boolean;
  selected: AuditView;
  counts?: Readonly<Partial<Record<AuditView, number>>>;
  /** Views hidden from the navigation (e.g. "functions" when ARM is off). */
  hiddenViews?: readonly AuditView[];
  catalogCount?: number;
  onSelect: (view: AuditView) => void;
  onClose: () => void;
}

export interface IAuditToolbarProps {
  label: string;
  compact: boolean;
  loading: boolean;
  viewLabel: string;
  onView?: () => void;
  filterCount?: number;
  onFilters?: () => void;
  onRefresh: () => void;
  onExport?: () => void;
}

export interface IAuditWorkspaceProps {
  dataSource: IAuditDataSource;
  formatDate: (value: Date | string) => string;
  layout?: IAppLayoutOptions;
  /** Opens the details of the single item this query matches. */
  focus?: IAuditQuery;
  variant?: AuditVariant;
  /** Hides the Azure Function Apps surface when the ARM scan is off. */
  hideFunctions?: boolean;
  onExpand?: () => void;
  onSnapshotLoaded?: (snapshot: IAuditSnapshot) => void;
}

export interface IAuditContentProps extends IAuditWorkspaceProps {
  roles: readonly string[];
}

export interface IAuditShellProps {
  data: IAuditSnapshotState;
  roles: readonly string[];
  formatDate: (value: Date | string) => string;
  layout?: IAppLayoutOptions;
  /** Hides the Azure Function Apps surface when the ARM scan is off. */
  hideFunctions?: boolean;
}

export interface IAuditOverviewProps {
  data: IAuditSnapshotState;
  formatDate: (value: Date | string) => string;
  focus?: IAuditQuery;
  layout?: IAppLayoutOptions;
  onExpand: () => void;
}

export interface IAuditOverviewSkeletonProps {
  layout?: IAppLayoutOptions;
}

export interface IOverviewHeaderProps {
  caption: string;
}

export interface IOverviewDetailsCardProps {
  icon: React.ReactElement;
  title: string;
  subtitle?: string;
  badges: React.ReactNode;
  children: React.ReactNode;
}

export interface IOverviewMatch {
  key: string;
  icon: React.ReactElement;
  title: string;
  subtitle: string;
  badges: React.ReactNode;
  open: () => void;
}

export interface IFiltersDrawerProps {
  open: boolean;
  filters: IPermissionFilters;
  resources: readonly string[];
  onClose: () => void;
  onApply: (filters: IPermissionFilters) => void;
}

export interface IFunctionAppDrawerProps {
  app?: IFunctionAppRow;
  spfxAppId: string;
  onClose: () => void;
  onOpenPermission: (permission: IPermissionRow) => void;
}

export interface IFunctionAppDetailsProps
  extends Omit<IFunctionAppDrawerProps, "app" | "onClose"> {
  app: IFunctionAppRow;
}

export interface IValuesProps {
  values: readonly string[];
}

export interface IFunctionAppsViewProps {
  scan?: IFunctionAppScan;
  spfxAppId: string;
  loading: boolean;
  compact: boolean;
  onRefresh: () => void;
  onOpenPermission: (permission: IPermissionRow) => void;
  requestedApp?: IFunctionAppRow;
  onRequestedAppHandled: () => void;
}

export interface IPermissionDrawerProps {
  permission?: IPermissionRow;
  principal: IServicePrincipalInfo;
  functionApps?: readonly IFunctionAppRow[];
  onClose: () => void;
  onOpenApp: (app: IAppPackage) => void;
  onOpenFunctionApp: (app: IFunctionAppRow) => void;
}

export interface IAppStateBadgesProps {
  app: IAppPackage;
}

export interface IPermissionsViewProps {
  snapshot: IAuditSnapshot;
  loading: boolean;
  compact: boolean;
  onRefresh: () => void;
  onOpenApp: (app: IAppPackage) => void;
  onOpenFunctionApp: (app: IFunctionAppRow) => void;
  requestedPermission?: IPermissionRow;
  onRequestedPermissionHandled: () => void;
}

export interface ISummaryCard<TRow, TFilter> {
  key: string;
  label: string;
  icon: React.ReactElement;
  foreground: string;
  background: string;
  filter: TFilter;
  count: (rows: readonly TRow[]) => number;
}

export interface ISummaryCardsProps<TRow, TFilter> {
  label: string;
  cards: readonly ISummaryCard<TRow, TFilter>[];
  rows: readonly TRow[];
  filter: TFilter;
  emptyFilter: TFilter;
  onFilter: (filter: TFilter) => void;
  /** Small tiles lay the icon beside the value. Defaults to medium. */
  size?: "medium" | "small";
  /** Selecting the active card clears the filter. Defaults to true. */
  toggle?: boolean;
}

export interface IDrawerSectionProps {
  title: string;
  count?: number;
  children: React.ReactNode;
}

export interface IAttributeProps {
  label: string;
  children: React.ReactNode;
  wide?: boolean;
}

export interface IClassificationBadgeProps {
  value: Classification;
}

export interface IRiskBadgeProps {
  value: Risk;
}

export interface IConsentBadgeProps {
  value: ConsentScope;
  userCount: number;
}

export interface IFunctionStatusBadgeProps {
  value: FunctionAppStatus;
}

export interface ISpfxClientBadgeProps {
  value: SpfxClientAccess;
}

export interface IFunctionStateBadgeProps {
  state: string;
}

export interface IEmptyStateProps {
  filtered: boolean;
  title: string;
  description: string;
  onClearFilters: () => void;
}

export interface IShowErrorProps {
  title: string;
  message: string;
}

export interface IFilterChipsOptions {
  key: string;
  label: string;
  remove: IPermissionFilters;
}
