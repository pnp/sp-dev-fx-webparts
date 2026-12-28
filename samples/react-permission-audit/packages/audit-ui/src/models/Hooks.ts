import type { IAdminAccess, IAuditSnapshot } from "./Audit";

export interface IAdminAccessState {
  access?: IAdminAccess;
  loading: boolean;
  error?: string;
  denied: boolean;
  reload: () => void;
}

export interface IAuditSnapshotState {
  snapshot?: IAuditSnapshot;
  loading: boolean;
  error?: string;
  refresh: () => void;
}

export interface IAppLayout {
  compact: boolean;
  navigationOpen: boolean;
  height?: number;
  toggleNavigation: () => void;
  closeNavigation: () => void;
}

export interface IAppLayoutOptions {
  /** Always use the compact (mobile) layout, whatever the width. */
  compact?: boolean;
  /** Fixed shell height in pixels; omit to fill the remaining viewport height. */
  height?: number;
  /** Minimum shell height in pixels. Defaults to 480. */
  minHeight?: number;
  /** Space kept below the shell when filling the viewport. Defaults to 16. */
  bottomGap?: number;
}
