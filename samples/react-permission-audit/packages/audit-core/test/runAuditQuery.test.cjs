const assert = require("node:assert/strict");
const test = require("node:test");
const { runAuditQuery } = require("../lib");

const snapshot = {
  principal: {
    id: "spfx",
    appId: "08e18876-6177-487e-b8b5-cf950c1e598c",
    displayName: "SharePoint Online Client Extensibility",
  },
  apps: [
    {
      key: "catalog|1",
      catalogUrl: "https://contoso.sharepoint.com/sites/appcatalog",
      catalogKind: "tenant",
      fileName: "sample.sppkg",
      title: "Sample app",
      version: "1.0.0",
      productId: "app-1",
      enabled: true,
      deployed: true,
      tenantWide: true,
      itemUrl: "https://contoso.sharepoint.com/item/1",
      declarations: [
        { resource: "Microsoft Graph", scope: "Application.ReadWrite.All" },
        { resource: "Microsoft Graph", scope: "Mail.Read" },
      ],
    },
  ],
  permissions: [
    {
      key: "graph|application",
      scope: "Application.ReadWrite.All",
      resource: "Microsoft Graph",
      resourceAppId: "00000003-0000-0000-c000-000000000000",
      resourceId: "graph",
      resourceAliases: ["Microsoft Graph"],
      consent: "allUsers",
      userConsentCount: 0,
      grantIds: ["grant-1"],
      classification: "declared",
      risk: "high",
      isMicrosoftResource: true,
      apps: [],
      deployedAppCount: 0,
    },
    {
      key: "graph|user",
      scope: "User.Read",
      resource: "Microsoft Graph",
      resourceAppId: "00000003-0000-0000-c000-000000000000",
      resourceId: "graph",
      resourceAliases: ["Microsoft Graph"],
      consent: "allUsers",
      userConsentCount: 0,
      grantIds: ["grant-2"],
      classification: "notDeclared",
      risk: "low",
      isMicrosoftResource: true,
      apps: [],
      deployedAppCount: 0,
    },
  ],
  catalogs: [
    {
      url: "https://contoso.sharepoint.com/sites/appcatalog",
      kind: "tenant",
      packageCount: 1,
    },
  ],
  functionApps: { apps: [] },
  issues: [],
  loadedAt: new Date("2026-12-06T20:00:00Z"),
};

snapshot.permissions[0].apps = snapshot.apps;
snapshot.permissions[0].deployedAppCount = 1;

test("permission usage is case-insensitive and returns the matching app", () => {
  const result = runAuditQuery(snapshot, {
    intent: "permissionUsage",
    permission: "application.readwrite.all",
  });
  assert.equal(result.kind, "permissions");
  assert.equal(result.permissions.length, 1);
  assert.equal(result.applications[0].title, "Sample app");
});

test("high risk and unrequested queries preserve distinct semantics", () => {
  const highRisk = runAuditQuery(snapshot, {
    intent: "highRiskPermissions",
  });
  const unrequested = runAuditQuery(snapshot, {
    intent: "unrequestedPermissions",
  });
  assert.equal(highRisk.permissions[0].scope, "Application.ReadWrite.All");
  assert.equal(unrequested.permissions[0].scope, "User.Read");
  assert.match(unrequested.warnings[0], /not proven to be unused/);
});

test("pending permissions are declarations without grants", () => {
  const result = runAuditQuery(snapshot, { intent: "pendingPermissions" });
  assert.equal(result.applications.length, 1);
  assert.equal(result.applications[0].pendingPermissions[0].scope, "Mail.Read");
});

test("an unfiltered permission details query returns every grant", () => {
  const result = runAuditQuery(snapshot, {
    intent: "permissionDetails",
  });
  assert.equal(result.kind, "permissions");
  assert.equal(result.permissions.length, snapshot.permissions.length);
  assert.equal(result.title, "All permissions granted to SPFx");
});

test("invalid permission queries fail explicitly", () => {
  assert.throws(
    () =>
      runAuditQuery(snapshot, {
        intent: "permissionUsage",
      }),
    /requires a permission or resource/,
  );
});
