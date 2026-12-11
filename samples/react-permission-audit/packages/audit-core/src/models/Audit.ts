/* eslint-disable @rushstack/no-new-null -- Graph and SharePoint REST responses use null. */
export type Classification = "declared" | "microsoftDefault" | "notDeclared";
export type Risk = "high" | "medium" | "low";
export type ConsentScope = "allUsers" | "someUsers";
export type CatalogKind = "tenant" | "site";

export interface IResourceAndScope {
  resource: string;
  scope: string;
}

export interface IServicePrincipalInfo {
  id: string;
  appId: string;
  displayName: string;
}

export interface IResourceInfo extends IServicePrincipalInfo {
  aliases: readonly string[];
  isMicrosoft: boolean;
  scopes: Readonly<
    Record<string, { displayName?: string; description?: string }>
  >;
}

export interface IRawGrant {
  id: string;
  resourceId: string;
  consentType: string;
  principalId?: string | null;
  scope?: string | null;
}

export interface IAppPackage {
  key: string;
  catalogUrl: string;
  catalogKind: CatalogKind;
  fileName: string;
  title: string;
  version: string;
  productId: string;
  enabled: boolean;
  deployed: boolean;
  tenantWide: boolean;
  itemUrl: string;
  modified?: string;
  declarations: readonly IResourceAndScope[];
  metadataError?: string;
}

export interface IPermissionRow {
  key: string;
  scope: string;
  resource: string;
  resourceAppId: string;
  resourceId: string;
  resourceAliases: readonly string[];
  scopeDisplayName?: string;
  scopeDescription?: string;
  consent: ConsentScope;
  userConsentCount: number;
  grantIds: readonly string[];
  classification: Classification;
  risk: Risk;
  isMicrosoftResource: boolean;
  apps: readonly IAppPackage[];
  deployedAppCount: number;
}

export interface IRequestedPermission extends IResourceAndScope {
  key: string;
  granted: boolean;
  permission?: IPermissionRow;
}

export interface ICatalogStatus {
  url: string;
  kind: CatalogKind;
  packageCount: number;
  error?: string;
}

export type FunctionAppStatus =
  | "ok"
  | "review"
  | "blocked"
  | "notSpfx"
  | "unreadable";
export type FunctionFinding =
  | "spfxBlocked"
  | "noCors"
  | "authOff"
  | "anonymous"
  | "anyClient"
  | "stopped";
export type SpfxClientAccess =
  | "allowed"
  | "anyClient"
  | "blocked"
  | "authOff";

export interface IFunctionAppConfig {
  id: string;
  name: string;
  isSlot: boolean;
  subscriptionId: string;
  subscription: string;
  resourceGroup: string;
  state: string;
  hostNames: readonly string[];
  entraAuth: boolean;
  clientId: string;
  audiences: readonly string[];
  allowedApplications: readonly string[];
  allowsAnonymous: boolean;
  corsOrigins: readonly string[];
  readError?: string;
}

export interface IGrantedApi {
  resourceId: string;
  displayName: string;
  appId: string;
  permissions: readonly IPermissionRow[];
}

export interface IFunctionAppRow extends IFunctionAppConfig {
  portalUrl: string;
  apis: readonly IGrantedApi[];
  apiNames: string;
  spfxClient: SpfxClientAccess;
  sharePointCors: boolean;
  status: FunctionAppStatus;
}

export interface IFunctionAppScan {
  apps: readonly IFunctionAppRow[];
  error?: string;
}

export interface IAuditSnapshot {
  principal: IServicePrincipalInfo;
  permissions: readonly IPermissionRow[];
  apps: readonly IAppPackage[];
  catalogs: readonly ICatalogStatus[];
  functionApps?: IFunctionAppScan;
  issues: readonly string[];
  loadedAt: Date;
}

export interface IPermissionFilters {
  classification: readonly Classification[];
  risk: readonly Risk[];
  resource: string;
  consent: ConsentScope | "";
  usage: "" | "deployed" | "notDeployed" | "unused";
}

export interface IAdminAccess {
  allowed: boolean;
  accountName: string;
  roles: readonly string[];
}

export interface IAuditDataSource {
  checkAccess(): Promise<IAdminAccess>;
  loadSnapshot(signal?: AbortSignal): Promise<IAuditSnapshot>;
}

export interface IAuditSettings {
  includeSiteCatalogs: boolean;
  additionalDefaultScopes: readonly IResourceAndScope[];
}

export interface IAppRow extends IAppPackage {
  requestedCount: number;
  pendingCount: number;
}
