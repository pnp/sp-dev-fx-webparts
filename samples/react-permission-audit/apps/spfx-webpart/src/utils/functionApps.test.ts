import type { IFunctionAppConfig, IResourceInfo } from "../models/Audit";
import {
  buildFunctionAppRows,
  filterFunctionApps,
  getFunctionFindings,
} from "./functionApps";
import { buildPermissionRows } from "./permissions";

const SPFX = "08e18876-6177-487e-b8b5-cf950c1e598c";
const SHAREPOINT = "https://contoso.sharepoint.com";

const api: IResourceInfo = {
  id: "alert-sp",
  appId: "alert-app",
  displayName: "kn-blue-alert",
  aliases: ["kn-blue-alert", "alert-app", "api://kn-blue-alert"],
  isMicrosoft: false,
  scopes: {},
};
const permissions = buildPermissionRows({
  grants: [
    {
      id: "g1",
      resourceId: api.id,
      consentType: "AllPrincipals",
      scope: "user_impersonation",
    },
  ],
  resources: new Map([[api.id, api]]),
  apps: [],
  defaults: [],
});

const config = (
  name: string,
  overrides: Partial<IFunctionAppConfig> = {},
): IFunctionAppConfig => ({
  id: `/subscriptions/s1/resourceGroups/rg/providers/Microsoft.Web/sites/${name}`,
  name,
  isSlot: false,
  subscriptionId: "s1",
  subscription: "Production",
  resourceGroup: "rg",
  state: "Running",
  hostNames: [`${name}.azurewebsites.net`],
  entraAuth: true,
  clientId: "alert-app",
  audiences: [],
  allowedApplications: [SPFX],
  allowsAnonymous: false,
  corsOrigins: [SHAREPOINT],
  ...overrides,
});

const build = (
  ...configs: IFunctionAppConfig[]
): ReturnType<typeof buildFunctionAppRows> =>
  buildFunctionAppRows({
    configs,
    permissions,
    spfxAppId: SPFX,
    sharePointOrigin: SHAREPOINT,
    tenantId: "tenant",
  });

describe("buildFunctionAppRows", () => {
  it("matches apps to SPFx-granted APIs by client ID or App ID URI audience", () => {
    const [byClientId, byAudience, unrelated] = build(
      config("by-client-id"),
      config("by-audience", {
        clientId: "other-app",
        audiences: ["API://kn-blue-alert/"],
      }),
      config("unrelated", { clientId: "other-app" }),
    );
    expect(byClientId.apiNames).toBe("kn-blue-alert");
    expect(byClientId.apis[0].permissions.map((p) => p.scope)).toEqual([
      "user_impersonation",
    ]);
    expect(byClientId.status).toBe("ok");
    expect(byAudience.apis.map((item) => item.appId)).toEqual(["alert-app"]);
    expect(unrelated.status).toBe("notSpfx");
  });

  it("blocks SPFx when the allow-list or CORS rejects it", () => {
    const [notAllowed, otherOrigins, wildcard] = build(
      config("not-allowed", { allowedApplications: ["legacy-spfx-app"] }),
      // Azure ignores "*" when other origins are listed.
      config("other-origins", {
        corsOrigins: ["*", "https://portal.azure.com"],
      }),
      config("wildcard", { corsOrigins: ["*"] }),
    );
    expect(notAllowed).toMatchObject({
      spfxClient: "blocked",
      status: "blocked",
    });
    expect(otherOrigins).toMatchObject({
      sharePointCors: false,
      status: "blocked",
    });
    expect(wildcard).toMatchObject({ sharePointCors: true, status: "ok" });
  });

  it("flags apps to review without blocking SPFx", () => {
    const [anyClient, authOff, stopped] = build(
      config("any-client", { allowedApplications: [] }),
      config("auth-off", { entraAuth: false, allowsAnonymous: true }),
      config("stopped", { state: "Stopped" }),
    );
    expect(anyClient.status).toBe("review");
    expect(getFunctionFindings(anyClient)).toEqual(["anyClient"]);
    expect(getFunctionFindings(authOff)).toEqual(["authOff"]);
    expect(getFunctionFindings(stopped)).toEqual(["stopped"]);
  });

  it("marks apps whose settings couldn't be read", () => {
    expect(build(config("denied", { readError: "Forbidden" }))[0].status).toBe(
      "unreadable",
    );
  });
});

describe("filterFunctionApps", () => {
  it("filters by status and searches API names and resource groups", () => {
    const rows = build(
      config("alert"),
      config("other", { clientId: "x", resourceGroup: "rg-hr" }),
    );
    expect(filterFunctionApps(rows, "", "notSpfx").map((r) => r.name)).toEqual([
      "other",
    ]);
    expect(
      filterFunctionApps(rows, "blue-alert", "").map((r) => r.name),
    ).toEqual(["alert"]);
    expect(filterFunctionApps(rows, "rg-hr", "").map((r) => r.name)).toEqual([
      "other",
    ]);
  });
});
