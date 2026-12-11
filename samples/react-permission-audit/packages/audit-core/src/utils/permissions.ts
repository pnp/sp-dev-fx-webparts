import type {
  Classification,
  IAppPackage,
  IPermissionFilters,
  IPermissionRow,
  IRawGrant,
  IRequestedPermission,
  IResourceAndScope,
  IResourceInfo,
} from "../models/Audit";
import type {
  IBuildPermissionRowsInput,
  ISort,
} from "../models/PermissionUtils";
import { assessRisk } from "../classification/risk";

export const EMPTY_FILTERS: IPermissionFilters = {
  classification: [],
  risk: [],
  resource: "",
  consent: "",
  usage: "",
};

const normalize = (value: string): string => value.trim().toLowerCase();

export function permissionKey(resource: string, scope: string): string {
  return `${normalize(resource)}|${normalize(scope)}`;
}

export function parseScopesNote(
  value: string | null | undefined,
): IResourceAndScope[] {
  if (!value?.trim()) return [];
  return value
    .split(/[;\r\n]+/)
    .filter((entry) => entry.trim())
    .map((entry) => {
      const separator = entry.lastIndexOf(",");
      const resource = entry.slice(0, separator).trim();
      const scope = entry.slice(separator + 1).trim();
      if (separator < 0 || !resource || !scope)
        throw new Error(`Invalid permission entry "${entry.trim()}".`);
      return { resource, scope };
    });
}

export function parseDefaultScopes(
  value: string | undefined,
): IResourceAndScope[] {
  return (value ?? "").split(/[;\r\n]+/).flatMap((line) => {
    try {
      return parseScopesNote(line);
    } catch {
      return [];
    }
  });
}

export function buildPermissionRows({
  grants,
  resources,
  apps,
  defaults,
}: IBuildPermissionRowsInput): IPermissionRow[] {
  const declared = new Map<string, IAppPackage[]>();
  for (const app of apps)
    for (const declaration of app.declarations) {
      const key = permissionKey(declaration.resource, declaration.scope);
      const list = declared.get(key) ?? [];
      if (!list.includes(app)) list.push(app);
      declared.set(key, list);
    }

  const defaultKeys = new Set(
    defaults.map(({ resource, scope }) => permissionKey(resource, scope)),
  );
  const rows = new Map<
    string,
    {
      scope: string;
      resource: IResourceInfo;
      grantIds: Set<string>;
      allUsers: boolean;
      users: Set<string>;
    }
  >();
  for (const grant of grants) {
    const resource = resources.get(grant.resourceId) ?? {
      id: grant.resourceId,
      appId: "",
      displayName: grant.resourceId,
      aliases: [grant.resourceId],
      isMicrosoft: false,
      scopes: {},
    };
    for (const scope of (grant.scope ?? "").split(/\s+/).filter(Boolean)) {
      const key = `${resource.id}|${normalize(scope)}`;
      const row = rows.get(key) ?? {
        scope,
        resource,
        grantIds: new Set<string>(),
        allUsers: false,
        users: new Set<string>(),
      };
      row.grantIds.add(grant.id);
      if (grant.consentType === "AllPrincipals") row.allUsers = true;
      else if (grant.principalId) row.users.add(grant.principalId);
      rows.set(key, row);
    }
  }

  return Array.from(rows, ([key, row]) => {
    const aliases = [row.resource.displayName, ...row.resource.aliases];
    const matched = Array.from(
      new Set(
        aliases.flatMap(
          (alias) => declared.get(permissionKey(alias, row.scope)) ?? [],
        ),
      ),
    );
    const isDefault = aliases.some((alias) =>
      defaultKeys.has(permissionKey(alias, row.scope)),
    );
    const classification: Classification = matched.length
      ? "declared"
      : isDefault
        ? "microsoftDefault"
        : "notDeclared";
    const scopeInfo =
      row.resource.scopes[row.scope] ??
      row.resource.scopes[
        Object.keys(row.resource.scopes).find(
          (name) => normalize(name) === normalize(row.scope),
        ) ?? ""
      ];
    return {
      key,
      scope: row.scope,
      resource: row.resource.displayName,
      resourceAppId: row.resource.appId,
      resourceId: row.resource.id,
      resourceAliases: Array.from(new Set(aliases)),
      scopeDisplayName: scopeInfo?.displayName,
      scopeDescription: scopeInfo?.description,
      consent: row.allUsers ? "allUsers" : "someUsers",
      userConsentCount: row.users.size,
      grantIds: Array.from(row.grantIds),
      classification,
      risk: assessRisk(row.scope),
      isMicrosoftResource: row.resource.isMicrosoft,
      apps: matched.sort((a, b) => a.title.localeCompare(b.title)),
      deployedAppCount: matched.filter((app) => app.deployed).length,
    };
  });
}

export function getRequestedPermissions(
  app: IAppPackage,
  rows: readonly IPermissionRow[],
): IRequestedPermission[] {
  return app.declarations.map((declaration) => {
    const key = permissionKey(declaration.resource, declaration.scope);
    const permission = rows.find((row) =>
      row.resourceAliases.some(
        (alias) => permissionKey(alias, row.scope) === key,
      ),
    );
    return { ...declaration, key, granted: !!permission, permission };
  });
}

export function countActiveFilters(filters: IPermissionFilters): number {
  return (
    filters.classification.length +
    filters.risk.length +
    (filters.resource ? 1 : 0) +
    (filters.consent ? 1 : 0) +
    (filters.usage ? 1 : 0)
  );
}

export function filterPermissions(
  rows: readonly IPermissionRow[],
  search: string,
  filters: IPermissionFilters,
): IPermissionRow[] {
  const terms = normalize(search).split(/\s+/).filter(Boolean);
  return rows.filter((row) => {
    if (
      filters.classification.length &&
      !filters.classification.includes(row.classification)
    )
      return false;
    if (filters.risk.length && !filters.risk.includes(row.risk)) return false;
    if (filters.resource && row.resource !== filters.resource) return false;
    if (filters.consent && row.consent !== filters.consent) return false;
    if (filters.usage === "deployed" && !row.deployedAppCount) return false;
    if (
      filters.usage === "notDeployed" &&
      (!row.apps.length || row.deployedAppCount)
    )
      return false;
    if (filters.usage === "unused" && row.apps.length) return false;
    if (!terms.length) return true;
    const text = normalize(
      [
        row.scope,
        row.resource,
        row.resourceAppId,
        row.scopeDisplayName ?? "",
        ...row.apps.flatMap((app) => [app.title, app.fileName]),
      ].join(" "),
    );
    return terms.every((term) => text.includes(term));
  });
}

export function filterApps<T extends IAppPackage>(
  apps: readonly T[],
  search: string,
): T[] {
  const terms = normalize(search).split(/\s+/).filter(Boolean);
  if (!terms.length) return [...apps];
  return apps.filter((app) => {
    const text = normalize(
      [
        app.title,
        app.fileName,
        app.version,
        app.catalogUrl,
        ...app.declarations.flatMap(({ resource, scope }) => [resource, scope]),
      ].join(" "),
    );
    return terms.every((term) => text.includes(term));
  });
}

export const PERMISSION_RANKS = {
  risk: { high: 3, medium: 2, low: 1 },
  classification: { notDeclared: 3, microsoftDefault: 2, declared: 1 },
};

export function sortBy<T>(
  items: readonly T[],
  sort: ISort<T>,
  ranks?: Partial<Record<keyof T & string, Readonly<Record<string, number>>>>,
): T[] {
  const direction = sort.descending ? -1 : 1;
  const rank = ranks?.[sort.field];
  return [...items].sort((a, b) => {
    const left = rank ? rank[String(a[sort.field])] : a[sort.field];
    const right = rank ? rank[String(b[sort.field])] : b[sort.field];
    if (typeof left === "number" && typeof right === "number")
      return (left - right) * direction;
    if (typeof left === "boolean" && typeof right === "boolean")
      return (Number(left) - Number(right)) * direction;
    return (
      String(left ?? "").localeCompare(String(right ?? ""), undefined, {
        sensitivity: "base",
      }) * direction
    );
  });
}

export function csvCell(value: unknown): string {
  let text = value === undefined || value === null ? "" : String(value);
  if (typeof value !== "number" && /^[\s]*[=+\-@]/.test(text))
    text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function createCsv(
  headers: readonly string[],
  rows: readonly (readonly unknown[])[],
): string {
  const lines = [headers, ...rows].map((row) => row.map(csvCell).join(","));
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}
