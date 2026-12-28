import type {
  FunctionAppStatus,
  FunctionFinding,
  IFunctionAppConfig,
  IFunctionAppRow,
  IGrantedApi,
  IPermissionRow,
  SpfxClientAccess,
} from "../models/Audit";
import type { IFunctionAppRowsInput } from "../models/FunctionAppUtils";

const normalize = (value: string): string =>
  value.trim().toLowerCase().replace(/\/+$/, "");
const BLOCKING_FINDINGS: ReadonlySet<FunctionFinding> = new Set([
  "spfxBlocked",
  "noCors",
]);

export const FUNCTION_RANKS = {
  status: { blocked: 5, unreadable: 4, review: 3, ok: 2, notSpfx: 1 },
  spfxClient: { blocked: 4, authOff: 3, anyClient: 2, allowed: 1 },
};

export function isRunning(state: string): boolean {
  return normalize(state) === "running";
}

function matchGrantedApis(
  app: IFunctionAppConfig,
  permissions: readonly IPermissionRow[],
): IGrantedApi[] {
  const audiences = new Set(
    [app.clientId, ...app.audiences].filter(Boolean).map(normalize),
  );
  const apis = new Map<
    string,
    Omit<IGrantedApi, "permissions"> & { permissions: IPermissionRow[] }
  >();
  for (const row of permissions) {
    if (
      ![row.resourceAppId, ...row.resourceAliases].some(
        (alias) => alias && audiences.has(normalize(alias)),
      )
    )
      continue;
    const api = apis.get(row.resourceId) ?? {
      resourceId: row.resourceId,
      displayName: row.resource,
      appId: row.resourceAppId,
      permissions: [],
    };
    api.permissions.push(row);
    apis.set(row.resourceId, api);
  }
  return Array.from(apis.values());
}

function getSpfxClientAccess(
  app: IFunctionAppConfig,
  spfxAppId: string,
): SpfxClientAccess {
  if (!app.entraAuth) return "authOff";
  if (!app.allowedApplications.length) return "anyClient";
  return app.allowedApplications.some(
    (id) => normalize(id) === normalize(spfxAppId),
  )
    ? "allowed"
    : "blocked";
}

function allowsOrigin(origins: readonly string[], origin: string): boolean {
  const explicit = origins.filter((value) => value.trim() !== "*");
  return explicit.length
    ? explicit.some((value) => normalize(value) === normalize(origin))
    : origins.length > 0;
}

export function getFunctionFindings(
  app: Pick<
    IFunctionAppRow,
    "spfxClient" | "sharePointCors" | "allowsAnonymous" | "state"
  >,
): FunctionFinding[] {
  const findings: FunctionFinding[] = [];
  if (app.spfxClient === "blocked") findings.push("spfxBlocked");
  if (!app.sharePointCors) findings.push("noCors");
  if (app.spfxClient === "authOff") findings.push("authOff");
  else if (app.allowsAnonymous) findings.push("anonymous");
  if (app.spfxClient === "anyClient") findings.push("anyClient");
  if (!isRunning(app.state)) findings.push("stopped");
  return findings;
}

function getStatus(app: Omit<IFunctionAppRow, "status">): FunctionAppStatus {
  if (app.readError) return "unreadable";
  if (!app.apis.length) return "notSpfx";
  const findings = getFunctionFindings(app);
  if (findings.some((finding) => BLOCKING_FINDINGS.has(finding)))
    return "blocked";
  return findings.length ? "review" : "ok";
}

export function buildFunctionAppRows({
  configs,
  permissions,
  spfxAppId,
  sharePointOrigin,
  tenantId,
}: IFunctionAppRowsInput): IFunctionAppRow[] {
  return configs.map((config) => {
    const apis = matchGrantedApis(config, permissions);
    const row = {
      ...config,
      portalUrl: `https://portal.azure.com/#@${tenantId}/resource${config.id}`,
      apis,
      apiNames: apis.map((api) => api.displayName).join(", "),
      spfxClient: getSpfxClientAccess(config, spfxAppId),
      sharePointCors: allowsOrigin(config.corsOrigins, sharePointOrigin),
    };
    return { ...row, status: getStatus(row) };
  });
}

export function filterFunctionApps(
  rows: readonly IFunctionAppRow[],
  search: string,
  status: FunctionAppStatus | "",
): IFunctionAppRow[] {
  const terms = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter((row) => {
    if (status && row.status !== status) return false;
    const text = [
      row.name,
      row.resourceGroup,
      row.subscription,
      row.apiNames,
      row.clientId,
      ...row.hostNames,
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => text.includes(term));
  });
}
