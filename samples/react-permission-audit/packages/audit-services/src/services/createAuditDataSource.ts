/* eslint-disable @rushstack/no-new-null -- Graph and SharePoint REST responses use null. */
import type {
  CatalogKind,
  IAdminAccess,
  IAppPackage,
  IAuditDataSource,
  IAuditSnapshot,
  ICatalogStatus,
  IFunctionAppConfig,
  IRawGrant,
  IResourceInfo,
  IServicePrincipalInfo,
} from "@spfx-permission-audit/audit-core";
import {
  buildFunctionAppRows,
  buildPermissionRows,
  parseScopesNote,
} from "@spfx-permission-audit/audit-core";
import {
  ADMIN_ROLE_TEMPLATES,
  APP_CATALOG_LIST_PATH,
  MICROSOFT_DEFAULT_SCOPES,
  MICROSOFT_OWNER_TENANTS,
  SPFX_PRINCIPAL_APP_ID,
} from "../constants/audit";
import { mapWithConcurrency } from "../utils/mapWithConcurrency";
import { AuditRequestError } from "./AuditRequestError";
import type { IArmRequester, IHttpRequester } from "../models/Requesters";
import { readFunctionApps } from "./readFunctionApps";
import type {
  IAuditDataSourceOptions,
  ICatalogItem,
  IGraphPage,
  IGraphServicePrincipal,
  ISharePointPage,
} from "../models/AuditSource";

export class AuditAccessError extends Error {
  public constructor(message: string) {
    super(message);
    Object.setPrototypeOf(this, AuditAccessError.prototype);
    this.name = "AuditAccessError";
  }
}

const CATALOG_FIELDS = [
  "Id",
  "Title",
  "FileLeafRef",
  "AppVersion",
  "AppProductID",
  "IsAppPackageEnabled",
  "IsClientSideSolutionDeployed",
  "SkipFeatureDeployment",
  "WebApiPermissionScopesNote",
  "Modified",
].join(",");

async function getAllPages<T>(
  requester: IHttpRequester,
  url: string,
  nextLinkProperty: "@odata.nextLink" | "odata.nextLink",
  signal?: AbortSignal,
): Promise<T[]> {
  const items: T[] = [];
  let next: string | undefined = url;
  while (next) {
    const page: IGraphPage<T> & ISharePointPage<T> = await requester.get(
      next,
      signal,
    );
    items.push(...(page.value ?? []));
    next = page[nextLinkProperty];
  }
  return items;
}

export function trimUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

/**
 * Fallback when the catalog list has no value in AppVersion (the internal
 * name differs per tenant provisioning): SPFx packages are emitted as
 * "{id}-{version}.sppkg", so recover the version from the file name.
 */
export function resolveAppVersion(item: ICatalogItem): string {
  if (item.AppVersion) return item.AppVersion;
  const match = /-(\d+\.\d+\.\d+(?:\.\d+)?(?:-\w+)?)\.sppkg$/i.exec(
    item.FileLeafRef ?? "",
  );
  return match ? match[1] : "";
}

export function toResourceInfo(
  principal: IGraphServicePrincipal,
): IResourceInfo {
  const scopes: Record<string, { displayName?: string; description?: string }> =
    {};
  for (const scope of principal.oauth2PermissionScopes ?? [])
    scopes[scope.value] = {
      displayName: scope.adminConsentDisplayName,
      description: scope.adminConsentDescription,
    };
  return {
    id: principal.id,
    appId: principal.appId,
    displayName: principal.displayName,
    aliases: [
      principal.displayName,
      principal.appId,
      ...(principal.servicePrincipalNames ?? []),
    ].filter(Boolean),
    isMicrosoft: MICROSOFT_OWNER_TENANTS.has(
      principal.appOwnerOrganizationId ?? "",
    ),
    scopes,
  };
}

export function toAppPackage(
  item: ICatalogItem,
  catalogUrl: string,
  catalogKind: CatalogKind,
): IAppPackage {
  let declarations: IAppPackage["declarations"] = [];
  let metadataError: string | undefined;
  try {
    declarations = parseScopesNote(item.WebApiPermissionScopesNote);
  } catch (error) {
    metadataError = error instanceof Error ? error.message : String(error);
  }
  return {
    key: `${catalogUrl}|${item.Id}`,
    catalogUrl,
    catalogKind,
    fileName: item.FileLeafRef,
    title: item.Title || item.FileLeafRef,
    version: resolveAppVersion(item),
    productId: item.AppProductID ?? "",
    enabled: item.IsAppPackageEnabled !== false,
    deployed: !!item.IsClientSideSolutionDeployed,
    tenantWide: !!item.SkipFeatureDeployment,
    itemUrl: `${catalogUrl}/${APP_CATALOG_LIST_PATH}/Forms/DispForm.aspx?ID=${item.Id}`,
    modified: item.Modified,
    declarations,
    metadataError,
  };
}

export function createAuditDataSource({
  graph,
  sharePoint,
  arm,
  webAbsoluteUrl,
  tenantId,
  accountName,
  settings,
}: IAuditDataSourceOptions): IAuditDataSource {
  let access: Promise<IAdminAccess> | undefined;

  const checkAccess = (): Promise<IAdminAccess> => {
    access ??= (async () => {
      try {
        const roles = await getAllPages<{
          roleTemplateId?: string;
          displayName?: string;
        }>(
          graph,
          "/me/transitiveMemberOf/microsoft.graph.directoryRole?$select=roleTemplateId,displayName",
          "@odata.nextLink",
        );
        const adminRoles = roles
          .map((role) => ADMIN_ROLE_TEMPLATES[role.roleTemplateId ?? ""])
          .filter(Boolean);
        return {
          allowed: adminRoles.length > 0,
          accountName,
          roles: Array.from(new Set(adminRoles)),
        };
      } catch (error) {
        access = undefined;
        if (error instanceof AuditRequestError && error.status === 403)
          throw new AuditAccessError(
            "Microsoft Graph denied the directory role check. Approve the Directory.Read.All request for this solution in SharePoint admin center > Advanced > API access.",
          );
        throw error;
      }
    })();
    return access;
  };

  const readCatalog = async (
    url: string,
    kind: CatalogKind,
    signal?: AbortSignal,
  ): Promise<{ status: ICatalogStatus; apps: IAppPackage[] }> => {
    try {
      const listPath = `${new URL(url).pathname.replace(/\/+$/, "")}/${APP_CATALOG_LIST_PATH}`;
      const items = await getAllPages<ICatalogItem>(
        sharePoint,
        `${url}/_api/web/GetList(@list)/items?@list='${encodeURIComponent(listPath.replace(/'/g, "''"))}'&$select=${CATALOG_FIELDS}&$top=500`,
        "odata.nextLink",
        signal,
      );
      const apps = items
        .filter((item) => /\.sppkg$/i.test(item.FileLeafRef ?? ""))
        .map((item) => toAppPackage(item, url, kind));
      return { status: { url, kind, packageCount: apps.length }, apps };
    } catch (error) {
      return {
        status: {
          url,
          kind,
          packageCount: 0,
          error: error instanceof Error ? error.message : String(error),
        },
        apps: [],
      };
    }
  };

  const loadCatalogs = async (
    issues: string[],
    signal?: AbortSignal,
  ): Promise<{ catalogs: ICatalogStatus[]; apps: IAppPackage[] }> => {
    const settingsResponse = await sharePoint.get<{
      CorporateCatalogUrl?: string | null;
    }>(`${trimUrl(webAbsoluteUrl)}/_api/SP_TenantSettings_Current`, signal);
    const tenantCatalog = settingsResponse.CorporateCatalogUrl
      ? trimUrl(settingsResponse.CorporateCatalogUrl)
      : undefined;
    if (!tenantCatalog) {
      issues.push("No tenant App Catalog is configured.");
      return { catalogs: [], apps: [] };
    }
    const targets: { url: string; kind: CatalogKind }[] = [
      { url: tenantCatalog, kind: "tenant" },
    ];
    if (settings.includeSiteCatalogs) {
      try {
        const sites = await getAllPages<{
          AbsoluteUrl?: string | null;
          ErrorMessage?: string | null;
          SiteID?: string | null;
        }>(
          sharePoint,
          `${tenantCatalog}/_api/web/tenantappcatalog/SiteCollectionAppCatalogsSites`,
          "odata.nextLink",
          signal,
        );
        for (const site of sites) {
          if (site.ErrorMessage || !site.AbsoluteUrl)
            issues.push(
              `Site App Catalog ${site.SiteID ?? ""} could not be resolved: ${site.ErrorMessage ?? "no URL"}`,
            );
          else targets.push({ url: trimUrl(site.AbsoluteUrl), kind: "site" });
        }
      } catch (error) {
        issues.push(
          `Site collection App Catalogs could not be listed: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
    const results = await mapWithConcurrency(targets, 4, ({ url, kind }) =>
      readCatalog(url, kind, signal),
    );
    for (const { status, apps } of results) {
      if (status.error)
        issues.push(
          `App Catalog ${status.url} could not be read: ${status.error}`,
        );
      for (const app of apps)
        if (app.metadataError)
          issues.push(`${app.fileName}: ${app.metadataError}`);
    }
    return {
      catalogs: results.map(({ status }) => status),
      apps: results.flatMap(({ apps }) => apps),
    };
  };

  const loadFunctionApps = async (
    requester: IArmRequester,
    issues: string[],
    signal?: AbortSignal,
  ): Promise<{ configs: IFunctionAppConfig[]; error?: string }> => {
    try {
      const configs = await readFunctionApps(requester, signal);
      for (const config of configs)
        if (config.readError)
          issues.push(
            `Function App ${config.name} settings could not be read: ${config.readError}`,
          );
      return { configs };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      issues.push(`Azure Function Apps could not be scanned: ${message}`);
      return { configs: [], error: message };
    }
  };

  return {
    checkAccess,
    async loadSnapshot(signal?: AbortSignal): Promise<IAuditSnapshot> {
      const verified = await checkAccess();
      if (!verified.allowed)
        throw new AuditAccessError(
          "Only Global Administrators, SharePoint Administrators and Global Readers can run this audit.",
        );
      const issues: string[] = [];
      const [principal, catalogResult, functionResult] = await Promise.all([
        graph.get<IServicePrincipalInfo>(
          `/servicePrincipals(appId='${SPFX_PRINCIPAL_APP_ID}')?$select=id,appId,displayName`,
          signal,
        ),
        loadCatalogs(issues, signal),
        arm && loadFunctionApps(arm, issues, signal),
      ]);
      const grants = await getAllPages<IRawGrant>(
        graph,
        `/servicePrincipals/${principal.id}/oauth2PermissionGrants`,
        "@odata.nextLink",
        signal,
      );
      const resourceIds = Array.from(new Set(grants.map((g) => g.resourceId)));
      const resources = new Map<string, IResourceInfo>();
      await mapWithConcurrency(resourceIds, 5, async (id) => {
        try {
          const resource = await graph.get<IGraphServicePrincipal>(
            `/servicePrincipals/${id}?$select=id,appId,displayName,servicePrincipalNames,appOwnerOrganizationId,oauth2PermissionScopes`,
            signal,
          );
          resources.set(id, toResourceInfo(resource));
        } catch (error) {
          issues.push(
            `Resource ${id} could not be resolved: ${error instanceof Error ? error.message : String(error)}`,
          );
        }
      });
      const permissions = buildPermissionRows({
        grants,
        resources,
        apps: catalogResult.apps,
        defaults: [
          ...MICROSOFT_DEFAULT_SCOPES,
          ...settings.additionalDefaultScopes,
        ],
      });
      return {
        principal,
        permissions,
        apps: catalogResult.apps,
        catalogs: catalogResult.catalogs,
        functionApps: functionResult && {
          apps: buildFunctionAppRows({
            configs: functionResult.configs,
            permissions,
            spfxAppId: principal.appId,
            sharePointOrigin: new URL(webAbsoluteUrl).origin,
            tenantId,
          }),
          error: functionResult.error,
        },
        issues,
        loadedAt: new Date(),
      };
    },
  };
}
