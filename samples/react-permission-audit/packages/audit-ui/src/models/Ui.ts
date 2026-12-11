import type { IAuditDataSource, IAuditSnapshot } from "./Audit";
import type { IAppLayoutOptions } from "./Hooks";
import type { AuditVariant, IAuditInitialState } from "./State";

export interface IWorkspaceStateCardProps {
  denied: boolean;
  message: string;
  accountName?: string;
  onRetry?: () => void;
  layout?: IAppLayoutOptions;
}

export interface ILoadingSkeletonProps {
  layout?: IAppLayoutOptions;
}

export interface ISearchControlProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export interface IAuditAppProps {
  dataSource?: IAuditDataSource;
  configurationError?: string;
  onRetryConfiguration: () => void;
  formatDate: (value: Date | string) => string;
  /** View, searches and filters shown first; defaults to all permissions. */
  initialState?: IAuditInitialState;
  layout?: IAppLayoutOptions;
  /** Defaults to the whole app ("workspace"). */
  variant?: AuditVariant;
  /**
   * Hides the Azure Function Apps surface (navigation tab and view) when the
   * host runs without the ARM scan. No scan-off banner is shown.
   */
  hideFunctions?: boolean;
  /** Called when the overview asks to open the full audit. */
  onExpand?: () => void;
  onSnapshotLoaded?: (snapshot: IAuditSnapshot) => void;
}
