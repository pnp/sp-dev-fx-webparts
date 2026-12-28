import type { IResourceAndScope } from "@spfx-permission-audit/audit-core";

/** "SharePoint Online Web Client Extensibility": the enterprise application SPFx uses for API access. */
export const SPFX_PRINCIPAL_APP_ID = "08e18876-6177-487e-b8b5-cf950c1e598c";

export const ADMIN_ROLE_TEMPLATES: Readonly<Record<string, string>> = {
  "62e90394-69f5-4237-9190-012177145e10": "Global Administrator",
  "f28a1f50-f6e7-4571-818b-6a12f2af6b6c": "SharePoint Administrator",
  "f2ef992c-3afb-46b9-b7cf-a126ee74c451": "Global Reader",
};

/** Owner tenants of Microsoft first-party service principals. */
export const MICROSOFT_OWNER_TENANTS: ReadonlySet<string> = new Set([
  "f8cdef31-a31e-4b4a-93e4-5f571e91255a",
  "72f988bf-86f1-41af-91ab-2d7cd011db47",
]);

/**
 * Scopes Microsoft adds to the SPFx principal for its own web parts, Viva
 * Connections cards and Teams/Copilot integration. Microsoft does not publish
 * an official list; this list is curated from tenants where no customer package
 * requests these scopes. Extend it in the web part property pane.
 */
export const MICROSOFT_DEFAULT_SCOPES: readonly IResourceAndScope[] = [
  ...[
    "App.Read.All",
    "Dashboard.Read.All",
    "Dataset.Read.All",
    "Fabric.Embed",
    "Item.Read.All",
    "MLModel.Execute.All",
    "Report.Read.All",
    "UserState.ReadWrite.All",
    "Workspace.Read.All",
  ].map((scope) => ({ resource: "Power BI Service", scope })),
  { resource: "PowerApps Service", scope: "user_impersonation" },
  { resource: "Dataverse", scope: "user_impersonation" },
  { resource: "Microsoft Forms", scope: "Forms.ReadWrite" },
  ...["Calendars.Read", "User.Read", "User.ReadBasic.All"].map((scope) => ({
    resource: "Office 365 Exchange Online",
    scope,
  })),
  ...[
    "AppCatalog.Read.All",
    "AppCatalog.Submit",
    "Calendars.ReadBasic",
    "Channel.Create",
    "Channel.ReadBasic.All",
    "ChatMember.Read",
    "EduAssignments.ReadBasic",
    "EduRoster.ReadBasic",
    "Files.Read",
    "FileStorageContainer.Selected",
    "InformationProtectionPolicy.Read",
    "People.Read.All",
    "PrinterShare.ReadBasic.All",
    "PrintJob.Create",
    "PrintJob.ReadBasic",
    "SensitivityLabel.Read",
    "Sites.Selected",
    "Tasks.ReadWrite",
    "Team.ReadBasic.All",
    "TeamsAppInstallation.ReadWriteForTeam",
    "TeamsAppInstallation.ReadWriteSelfForTeam",
    "TeamsTab.Create",
  ].map((scope) => ({ resource: "Microsoft Graph", scope })),
];

export const APP_CATALOG_LIST_PATH = "AppCatalog";

/** Azure Resource Manager, requested as "Azure Resource Manager, user_impersonation". */
export const ARM_URL = "https://management.azure.com";
export const ARM_WEB_API_VERSION = "2024-04-01";
export const RESOURCE_GRAPH_URL = `${ARM_URL}/providers/Microsoft.ResourceGraph/resources?api-version=2024-04-01`;

/**
 * Function Apps and deployment slots in every subscription the user can read.
 * Logic Apps Standard also use the "functionapp" kind, so workflow apps are excluded.
 */
export const FUNCTION_APPS_QUERY = [
  "resources",
  "| where type in~ ('microsoft.web/sites', 'microsoft.web/sites/slots') and kind contains 'functionapp' and kind !contains 'workflow'",
  "| join kind=leftouter (resourcecontainers | where type =~ 'microsoft.resources/subscriptions' | project subscriptionId, subscription = name) on subscriptionId",
  "| project id, name, type, subscriptionId, subscription, resourceGroup, state = tostring(properties.state), hostNames = properties.hostNames",
  "| order by name asc",
].join(" ");
