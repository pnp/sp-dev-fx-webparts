import type { IAuditSnapshot } from "../models/Audit";
import { createAuditDataSource } from "./createAuditDataSource";
import {
  AuditRequestError,
  type IArmRequester,
  type IHttpRequester,
} from "./AuditRequestError";

const web = "https://contoso.sharepoint.com/sites/admin";
const catalog = "https://contoso.sharepoint.com/sites/appcatalog";

function requester(
  routes: Record<string, unknown>,
): IHttpRequester & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    async get<T>(url: string): Promise<T> {
      calls.push(url);
      const route = Object.keys(routes).find((prefix) =>
        url.startsWith(prefix),
      );
      if (!route) throw new AuditRequestError(`No route for ${url}`, 404);
      const value = routes[route];
      if (value instanceof Error) throw value;
      return value as T;
    },
  };
}

const adminRoles = {
  "/me/transitiveMemberOf": {
    value: [{ roleTemplateId: "f28a1f50-f6e7-4571-818b-6a12f2af6b6c" }],
  },
};

const graphRoutes = {
  ...adminRoles,
  "/servicePrincipals(appId=": {
    id: "spfx-sp",
    appId: "08e18876-6177-487e-b8b5-cf950c1e598c",
    displayName: "SharePoint Online Web Client Extensibility",
  },
  "/servicePrincipals/spfx-sp/oauth2PermissionGrants": {
    value: [
      {
        id: "g1",
        resourceId: "graph-sp",
        consentType: "AllPrincipals",
        scope: "User.Read Sites.FullControl.All",
      },
    ],
  },
  "/servicePrincipals/graph-sp": {
    id: "graph-sp",
    appId: "00000003-0000-0000-c000-000000000000",
    displayName: "Microsoft Graph",
    servicePrincipalNames: ["https://graph.microsoft.com"],
    appOwnerOrganizationId: "f8cdef31-a31e-4b4a-93e4-5f571e91255a",
    oauth2PermissionScopes: [
      {
        value: "User.Read",
        adminConsentDisplayName: "Sign in and read user profile",
      },
    ],
  },
};

const sharePointRoutes = (siteCatalogs: unknown): Record<string, unknown> => ({
  [`${web}/_api/SP_TenantSettings_Current`]: {
    CorporateCatalogUrl: `${catalog}/`,
  },
  [`${catalog}/_api/web/tenantappcatalog/SiteCollectionAppCatalogsSites`]:
    siteCatalogs,
  [`${catalog}/_api/web/GetList`]: {
    value: [
      {
        Id: 1,
        Title: "Directory",
        FileLeafRef: "directory.sppkg",
        IsClientSideSolutionDeployed: true,
        WebApiPermissionScopesNote: "Microsoft Graph, User.Read",
      },
      { Id: 2, FileLeafRef: "readme.txt" },
      {
        Id: 3,
        FileLeafRef: "broken.sppkg",
        WebApiPermissionScopesNote: "garbage",
      },
    ],
  },
});

const settings = { includeSiteCatalogs: true, additionalDefaultScopes: [] };

describe("createAuditDataSource", () => {
  it("loads grants, resources and catalog packages for administrators", async () => {
    const source = createAuditDataSource({
      graph: requester(graphRoutes),
      sharePoint: requester(sharePointRoutes({ value: [] })),
      webAbsoluteUrl: web,
      tenantId: "contoso-tenant",
      accountName: "admin@contoso.com",
      settings,
    });
    const snapshot = await source.loadSnapshot();
    expect(snapshot.principal.id).toBe("spfx-sp");
    expect(snapshot.apps.map((app) => app.fileName)).toEqual([
      "directory.sppkg",
      "broken.sppkg",
    ]);
    expect(
      snapshot.permissions.find((row) => row.scope === "User.Read"),
    ).toMatchObject({
      classification: "declared",
      isMicrosoftResource: true,
      scopeDisplayName: "Sign in and read user profile",
    });
    expect(
      snapshot.permissions.find((row) => row.scope === "Sites.FullControl.All")
        ?.classification,
    ).toBe("notDeclared");
    expect(snapshot.issues).toEqual([expect.stringContaining("broken.sppkg")]);
  });

  it("refuses to load data for users without an admin role", async () => {
    const graph = requester({
      ...graphRoutes,
      "/me/transitiveMemberOf": { value: [{ roleTemplateId: "other" }] },
    });
    const source = createAuditDataSource({
      graph,
      sharePoint: requester({}),
      webAbsoluteUrl: web,
      tenantId: "contoso-tenant",
      accountName: "user@contoso.com",
      settings,
    });
    await expect(source.checkAccess()).resolves.toMatchObject({
      allowed: false,
    });
    await expect(source.loadSnapshot()).rejects.toThrow(
      "Only Global Administrators",
    );
    expect(
      graph.calls.some((url) => url.includes("oauth2PermissionGrants")),
    ).toBe(false);
  });

  it("reports unreadable site catalogs as issues without failing the audit", async () => {
    const source = createAuditDataSource({
      graph: requester(graphRoutes),
      sharePoint: requester(
        sharePointRoutes({
          value: [
            {
              AbsoluteUrl: "https://contoso.sharepoint.com/sites/finance",
              ErrorMessage: null,
            },
            { AbsoluteUrl: null, ErrorMessage: "Access denied", SiteID: "s2" },
          ],
        }),
      ),
      webAbsoluteUrl: web,
      tenantId: "contoso-tenant",
      accountName: "admin@contoso.com",
      settings,
    });
    const snapshot = await source.loadSnapshot();
    expect(snapshot.catalogs.map((item) => [item.url, !!item.error])).toEqual([
      [catalog, false],
      ["https://contoso.sharepoint.com/sites/finance", true],
    ]);
    expect(snapshot.issues).toEqual(
      expect.arrayContaining([
        expect.stringContaining("s2 could not be resolved: Access denied"),
        expect.stringContaining("sites/finance could not be read"),
      ]),
    );
  });

  it("explains a Graph 403 on the role check as a missing API approval", async () => {
    const source = createAuditDataSource({
      graph: requester({
        "/me/transitiveMemberOf": new AuditRequestError("Forbidden", 403),
      }),
      sharePoint: requester({}),
      webAbsoluteUrl: web,
      tenantId: "contoso-tenant",
      accountName: "admin@contoso.com",
      settings,
    });
    await expect(source.checkAccess()).rejects.toThrow("Directory.Read.All");
  });

  describe("Azure Function App scan", () => {
    const site = (name: string): string =>
      `/subscriptions/s1/resourceGroups/rg/providers/Microsoft.Web/sites/${name}`;
    const alertGrants = {
      ...graphRoutes,
      "/servicePrincipals/spfx-sp/oauth2PermissionGrants": {
        value: [
          {
            id: "g2",
            resourceId: "alert-sp",
            consentType: "AllPrincipals",
            scope: "user_impersonation",
          },
        ],
      },
      "/servicePrincipals/alert-sp": {
        id: "alert-sp",
        appId: "alert-app",
        displayName: "kn-blue-alert",
        servicePrincipalNames: ["api://alert-app"],
        appOwnerOrganizationId: "contoso-tenant",
      },
    };

    function arm(
      graphPages: unknown[] | Error,
      routes: Record<string, unknown>,
    ): IArmRequester & { posts: unknown[] } {
      const pages = Array.isArray(graphPages) ? [...graphPages] : [];
      const posts: unknown[] = [];
      return {
        posts,
        ...requester(routes),
        async post<T>(_url: string, body: unknown): Promise<T> {
          posts.push(body);
          if (graphPages instanceof Error) throw graphPages;
          return pages.shift() as T;
        },
      };
    }

    const load = (armRequester: IArmRequester): Promise<IAuditSnapshot> =>
      createAuditDataSource({
        graph: requester(alertGrants),
        sharePoint: requester(sharePointRoutes({ value: [] })),
        arm: armRequester,
        webAbsoluteUrl: web,
        tenantId: "contoso-tenant",
        accountName: "admin@contoso.com",
        settings,
      }).loadSnapshot();

    it("pages through Resource Graph and matches apps to SPFx-granted APIs", async () => {
      const armRequester = arm(
        [
          {
            data: [
              {
                id: site("alert"),
                name: "alert",
                type: "microsoft.web/sites",
                subscriptionId: "s1",
                subscription: "Production",
                resourceGroup: "rg",
                state: "Running",
                hostNames: ["alert.azurewebsites.net"],
              },
            ],
            $skipToken: "page-2",
          },
          {
            data: [
              {
                id: site("other"),
                name: "other",
                type: "microsoft.web/sites",
                subscriptionId: "s1",
                resourceGroup: "rg",
                state: "Running",
              },
            ],
          },
        ],
        {
          [`https://management.azure.com${site("alert")}/config/authsettingsV2`]:
            {
              properties: {
                platform: { enabled: true },
                globalValidation: {
                  requireAuthentication: true,
                  unauthenticatedClientAction: "Return401",
                },
                identityProviders: {
                  azureActiveDirectory: {
                    enabled: true,
                    registration: { clientId: "alert-app" },
                    validation: {
                      defaultAuthorizationPolicy: {
                        allowedApplications: [
                          "08e18876-6177-487e-b8b5-cf950c1e598c",
                        ],
                      },
                    },
                  },
                },
              },
            },
          [`https://management.azure.com${site("alert")}/config/web`]: {
            properties: {
              cors: { allowedOrigins: ["https://contoso.sharepoint.com"] },
            },
          },
          [`https://management.azure.com${site("other")}/config/authsettingsV2`]:
            new AuditRequestError("Forbidden", 403),
          [`https://management.azure.com${site("other")}/config/web`]: {},
        },
      );
      const snapshot = await load(armRequester);
      expect(armRequester.posts).toEqual([
        expect.objectContaining({
          options: expect.objectContaining({ $skipToken: undefined }),
        }),
        expect.objectContaining({
          options: expect.objectContaining({ $skipToken: "page-2" }),
        }),
      ]);
      const [alert, other] = snapshot.functionApps!.apps;
      expect(alert).toMatchObject({
        status: "ok",
        spfxClient: "allowed",
        sharePointCors: true,
        apiNames: "kn-blue-alert",
        subscription: "Production",
        portalUrl: `https://portal.azure.com/#@contoso-tenant/resource${site("alert")}`,
      });
      expect(other).toMatchObject({
        status: "unreadable",
        subscription: "s1",
        readError: "Forbidden",
      });
      expect(snapshot.issues).toEqual(
        expect.arrayContaining([
          "Function App other settings could not be read: Forbidden",
        ]),
      );
    });

    it("reports a failed Resource Graph query without failing the audit", async () => {
      const snapshot = await load(
        arm(new AuditRequestError("AADSTS65001: consent required", 400), {}),
      );
      expect(snapshot.permissions).toHaveLength(1);
      expect(snapshot.functionApps).toEqual({
        apps: [],
        error: "AADSTS65001: consent required",
      });
      expect(snapshot.issues).toEqual(
        expect.arrayContaining([
          expect.stringContaining("Azure Function Apps could not be scanned"),
        ]),
      );
    });
  });
});
