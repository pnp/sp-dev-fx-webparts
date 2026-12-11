import * as React from "react";
import { createRoot } from "react-dom/client";
import { AuditApp } from "@spfx-permission-audit/audit-ui";
import { MICROSOFT_DEFAULT_SCOPES } from "@spfx-permission-audit/audit-services";
import type {
  IAppPackage,
  IAuditDataSource,
  IFunctionAppConfig,
  IRawGrant,
  IResourceInfo,
} from "../../src/models/Audit";
import {
  buildPermissionRows,
  parseScopesNote,
} from "../../src/utils/permissions";
import { buildFunctionAppRows } from "../../src/utils/functionApps";

// Synthetic data only: no tenant identifiers or Microsoft 365 connection.
const resource = (
  id: string,
  displayName: string,
  isMicrosoft: boolean,
  aliases: string[] = [],
): IResourceInfo => ({
  id,
  appId: `${id}-app-id`,
  displayName,
  aliases: [displayName, ...aliases],
  isMicrosoft,
  scopes: {
    "User.Read": { displayName: "Sign in and read user profile" },
    "User.Read.All": { displayName: "Read all users' full profiles" },
    "Sites.FullControl.All": {
      displayName: "Have full control of all site collections",
    },
  },
});
const resources = new Map(
  [
    resource("graph", "Microsoft Graph", true),
    resource("spo", "Office 365 SharePoint Online", true),
    resource("powerbi", "Power BI Service", true),
    resource("alert", "contoso-alert-api", false, ["api://contoso-alert"]),
    resource("hr", "Contoso HR API", false),
  ].map((item) => [item.id, item]),
);

const grants: IRawGrant[] = [
  {
    id: "grant-graph",
    resourceId: "graph",
    consentType: "AllPrincipals",
    scope: `User.Read User.Read.All User.ReadBasic.All Group.Read.All Sites.Read.All Files.ReadWrite.All Presence.Read.All Calendars.Read Mail.Send ${MICROSOFT_DEFAULT_SCOPES.filter(
      (item) => item.resource === "Microsoft Graph",
    )
      .map((item) => item.scope)
      .join(" ")}`,
  },
  {
    id: "grant-mail",
    resourceId: "graph",
    consentType: "Principal",
    principalId: "u1",
    scope: "Mail.Read",
  },
  {
    id: "grant-spo",
    resourceId: "spo",
    consentType: "AllPrincipals",
    scope: "Sites.FullControl.All TermStore.ReadWrite.All",
  },
  {
    id: "grant-pbi",
    resourceId: "powerbi",
    consentType: "AllPrincipals",
    scope: "Report.Read.All Dataset.Read.All Workspace.Read.All",
  },
  {
    id: "grant-alert",
    resourceId: "alert",
    consentType: "AllPrincipals",
    scope: "user_impersonation",
  },
  {
    id: "grant-hr",
    resourceId: "hr",
    consentType: "AllPrincipals",
    scope: "access_as_user",
  },
];

const pkg = (
  id: number,
  title: string,
  note: string,
  deployed = true,
): IAppPackage => ({
  key: `tenant|${id}`,
  catalogUrl: "https://contoso.sharepoint.com/sites/appcatalog",
  catalogKind: "tenant",
  fileName: `${title.toLowerCase().replace(/\s+/g, "-")}.sppkg`,
  title,
  version: `1.${id}.0.0`,
  productId: `00000000-0000-0000-0000-00000000000${id}`,
  enabled: true,
  deployed,
  tenantWide: id % 2 === 0,
  itemUrl: "#",
  modified: "2026-10-01T10:00:00Z",
  declarations: parseScopesNote(note),
});
const apps = [
  pkg(
    1,
    "Local IT Directory",
    "Microsoft Graph, User.Read; Microsoft Graph, Lists.SelectedOperations.Selected",
  ),
  pkg(
    2,
    "Modern Search",
    "Microsoft Graph, User.Read.All; Microsoft Graph, Files.Read.All; Microsoft Graph, Presence.Read.All; Microsoft Graph, Calendars.Read",
  ),
  pkg(
    3,
    "Team Passport",
    "Microsoft Graph, Group.Read.All; Microsoft Graph, User.ReadBasic.All; Microsoft Graph, Presence.Read.All",
  ),
  pkg(4, "Alert Command Set", "api://contoso-alert, user_impersonation", false),
  pkg(5, "News Rollup", "Microsoft Graph, Sites.Read.All"),
  pkg(6, "Learning Pathways", "Microsoft Graph, Files.ReadWrite.All"),
  pkg(7, "Welcome Banner", ""),
];

const SPFX_APP_ID = "08e18876-6177-487e-b8b5-cf950c1e598c";
const SHAREPOINT = "https://contoso.sharepoint.com";
const functionApp = (
  name: string,
  overrides: Partial<IFunctionAppConfig>,
): IFunctionAppConfig => ({
  id: `/subscriptions/00000000-0000-0000-0000-000000000001/resourceGroups/rg-${name}/providers/Microsoft.Web/sites/${name}`,
  name,
  isSlot: false,
  subscriptionId: "00000000-0000-0000-0000-000000000001",
  subscription: "Contoso Production",
  resourceGroup: `rg-${name}`,
  state: "Running",
  hostNames: [`${name}.azurewebsites.net`],
  entraAuth: true,
  clientId: "",
  audiences: [],
  allowedApplications: [SPFX_APP_ID],
  allowsAnonymous: false,
  corsOrigins: [SHAREPOINT],
  ...overrides,
});
const functionConfigs = [
  functionApp("func-hr-api", { clientId: "hr-app-id" }),
  functionApp("func-alert-api", {
    clientId: "other-client",
    audiences: ["api://contoso-alert"],
    state: "Stopped",
    allowedApplications: [],
    corsOrigins: ["*"],
  }),
  functionApp("func-hr-api-staging", {
    id: "/subscriptions/00000000-0000-0000-0000-000000000001/resourceGroups/rg-func-hr-api/providers/Microsoft.Web/sites/func-hr-api/slots/staging",
    name: "func-hr-api/staging",
    resourceGroup: "rg-func-hr-api",
    hostNames: ["func-hr-api-staging.azurewebsites.net"],
    isSlot: true,
    clientId: "hr-app-id",
    allowedApplications: ["11111111-2222-3333-4444-555555555555"],
  }),
  functionApp("func-ingestion", {
    entraAuth: false,
    allowedApplications: [],
    corsOrigins: [],
  }),
  functionApp("func-reports", {
    readError: "The client does not have authorization to perform action.",
    entraAuth: false,
    allowedApplications: [],
    corsOrigins: [],
  }),
];

const permissions = buildPermissionRows({
  grants,
  resources,
  apps,
  defaults: MICROSOFT_DEFAULT_SCOPES,
});

const dataSource: IAuditDataSource = {
  checkAccess: async () => ({
    allowed: true,
    accountName: "admin@contoso.com",
    roles: ["SharePoint Administrator"],
  }),
  loadSnapshot: async () => ({
    principal: {
      id: "spfx-principal",
      appId: SPFX_APP_ID,
      displayName: "SharePoint Online Web Client Extensibility",
    },
    permissions,
    apps,
    catalogs: [
      {
        url: "https://contoso.sharepoint.com/sites/appcatalog",
        kind: "tenant",
        packageCount: apps.length,
      },
    ],
    functionApps: {
      apps: buildFunctionAppRows({
        configs: functionConfigs,
        permissions,
        spfxAppId: SPFX_APP_ID,
        sharePointOrigin: SHAREPOINT,
        tenantId: "contoso.onmicrosoft.com",
      }),
    },
    issues: ["Site App Catalog 1a2b could not be resolved: Access denied"],
    loadedAt: new Date(),
  }),
};

const dark = new URLSearchParams(window.location.search).has("dark");
document.body.style.background = dark ? "#1f1f1f" : "#faf9f8";
document.body.style.padding = "16px";
createRoot(document.getElementById("root")!).render(
  <AuditApp
    dataSource={dataSource}
    onRetryConfiguration={() => undefined}
    formatDate={(value) => new Date(value).toLocaleString("en-GB")}
  />,
);
