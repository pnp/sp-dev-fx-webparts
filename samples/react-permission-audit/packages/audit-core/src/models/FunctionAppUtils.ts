import type { IFunctionAppConfig, IPermissionRow } from "./Audit";

export interface IFunctionAppRowsInput {
  configs: readonly IFunctionAppConfig[];
  permissions: readonly IPermissionRow[];
  spfxAppId: string;
  sharePointOrigin: string;
  tenantId: string;
}
