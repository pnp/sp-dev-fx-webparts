import type {
  IAuditSettings,
  IServicePrincipalInfo,
} from "@spfx-permission-audit/audit-core";
import type { IArmRequester, IHttpRequester } from "./Requesters";

export interface IGraphPage<T> {
  value: T[];
  "@odata.nextLink"?: string;
}

export interface ISharePointPage<T> {
  value: T[];
  "odata.nextLink"?: string;
}

export interface IGraphServicePrincipal extends IServicePrincipalInfo {
  servicePrincipalNames?: string[];
  appOwnerOrganizationId?: string | null;
  oauth2PermissionScopes?: {
    value: string;
    adminConsentDisplayName?: string;
    adminConsentDescription?: string;
  }[];
}

export interface ICatalogItem {
  Id: number;
  Title?: string | null;
  FileLeafRef: string;
  AppVersion?: string | null;
  AppProductID?: string | null;
  IsAppPackageEnabled?: boolean | null;
  IsClientSideSolutionDeployed?: boolean | null;
  SkipFeatureDeployment?: boolean | null;
  WebApiPermissionScopesNote?: string | null;
  Modified?: string;
}

export interface IAuditDataSourceOptions {
  graph: IHttpRequester;
  sharePoint: IHttpRequester;
  arm?: IArmRequester;
  webAbsoluteUrl: string;
  tenantId: string;
  accountName: string;
  settings: IAuditSettings;
}
