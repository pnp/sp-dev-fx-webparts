import type {
  IAppPackage,
  IPermissionRow,
  IRawGrant,
  IResourceInfo,
} from "../models/Audit";
import {
  EMPTY_FILTERS,
  PERMISSION_RANKS,
  assessRisk,
  buildPermissionRows,
  createCsv,
  filterPermissions,
  getRequestedPermissions,
  parseDefaultScopes,
  parseScopesNote,
  sortBy,
} from "./permissions";

const graph: IResourceInfo = {
  id: "graph-sp",
  appId: "00000003-0000-0000-c000-000000000000",
  displayName: "Microsoft Graph",
  aliases: [
    "Microsoft Graph",
    "00000003-0000-0000-c000-000000000000",
    "https://graph.microsoft.com",
  ],
  isMicrosoft: true,
  scopes: { "User.Read.All": { displayName: "Read all users' full profiles" } },
};
const customApi: IResourceInfo = {
  id: "alert-sp",
  appId: "alert-app",
  displayName: "kn-blue-alert",
  aliases: ["kn-blue-alert", "alert-app", "api://kn-blue-alert"],
  isMicrosoft: false,
  scopes: {},
};
const resources = new Map([
  [graph.id, graph],
  [customApi.id, customApi],
]);

const app = (key: string, note: string, deployed = true): IAppPackage => ({
  key,
  catalogUrl: "https://contoso.sharepoint.com/sites/appcatalog",
  catalogKind: "tenant",
  fileName: `${key}.sppkg`,
  title: key,
  version: "1.0.0.0",
  productId: "",
  enabled: true,
  deployed,
  tenantWide: false,
  itemUrl: "",
  declarations: parseScopesNote(note),
});

const grants: IRawGrant[] = [
  {
    id: "g1",
    resourceId: "graph-sp",
    consentType: "AllPrincipals",
    scope: " User.Read.All  Team.ReadBasic.All Sites.FullControl.All ",
  },
  {
    id: "g2",
    resourceId: "alert-sp",
    consentType: "AllPrincipals",
    scope: "user_impersonation",
  },
  {
    id: "g3",
    resourceId: "graph-sp",
    consentType: "Principal",
    principalId: "u1",
    scope: "Mail.Read",
  },
  {
    id: "g4",
    resourceId: "graph-sp",
    consentType: "Principal",
    principalId: "u2",
    scope: "mail.read",
  },
];

describe("parseScopesNote", () => {
  it("splits entries at the last comma so resource names can contain commas", () => {
    expect(
      parseScopesNote(
        "Contoso, Inc API, user_impersonation; Microsoft Graph, User.Read",
      ),
    ).toEqual([
      { resource: "Contoso, Inc API", scope: "user_impersonation" },
      { resource: "Microsoft Graph", scope: "User.Read" },
    ]);
  });

  it("rejects malformed entries instead of silently dropping them", () => {
    expect(() => parseScopesNote("MissingScope")).toThrow(
      "Invalid permission entry",
    );
  });

  it("ignores invalid lines in administrator-entered defaults", () => {
    expect(
      parseDefaultScopes("Microsoft Graph, Bookings.Read.All\nbad line"),
    ).toEqual([{ resource: "Microsoft Graph", scope: "Bookings.Read.All" }]);
  });
});

describe("buildPermissionRows", () => {
  const apps = [
    app("directory", "Microsoft Graph, user.read.all"),
    app("alert", "api://kn-blue-alert, user_impersonation", false),
  ];
  const rows = buildPermissionRows({
    grants,
    resources,
    apps,
    defaults: [{ resource: "Microsoft Graph", scope: "Team.ReadBasic.All" }],
  });
  const byScope = (scope: string): IPermissionRow =>
    rows.find((row) => row.scope.toLowerCase() === scope.toLowerCase())!;

  it("classifies declared, Microsoft default and undeclared scopes", () => {
    expect(byScope("User.Read.All").classification).toBe("declared");
    expect(byScope("Team.ReadBasic.All").classification).toBe(
      "microsoftDefault",
    );
    expect(byScope("Sites.FullControl.All").classification).toBe("notDeclared");
  });

  it("matches packages that reference an API by App ID URI", () => {
    const row = byScope("user_impersonation");
    expect(row.classification).toBe("declared");
    expect(row.apps.map((item) => item.key)).toEqual(["alert"]);
    expect(row.deployedAppCount).toBe(0);
  });

  it("merges per-user grants of the same scope and counts the users", () => {
    const row = byScope("Mail.Read");
    expect(row.consent).toBe("someUsers");
    expect(row.userConsentCount).toBe(2);
    expect(row.grantIds).toEqual(["g3", "g4"]);
  });

  it("uses the API's scope display name", () => {
    expect(byScope("User.Read.All").scopeDisplayName).toBe(
      "Read all users' full profiles",
    );
  });

  it("reports requested scopes that are not granted", () => {
    const requester = app(
      "pending",
      "Microsoft Graph, User.Read.All; Microsoft Graph, Calendars.Read",
    );
    const requested = getRequestedPermissions(requester, rows);
    expect(requested.map((item) => item.granted)).toEqual([true, false]);
  });

  it("filters by usage and search terms across apps", () => {
    expect(
      filterPermissions(rows, "", { ...EMPTY_FILTERS, usage: "unused" })
        .map((row) => row.scope)
        .sort(),
    ).toEqual(["Mail.Read", "Sites.FullControl.All", "Team.ReadBasic.All"]);
    expect(
      filterPermissions(rows, "alert", EMPTY_FILTERS).map((row) => row.scope),
    ).toEqual(["user_impersonation"]);
    expect(
      filterPermissions(rows, "", { ...EMPTY_FILTERS, usage: "notDeployed" }),
    ).toHaveLength(1);
  });

  it("sorts risk by severity rather than alphabetically", () => {
    const sorted = sortBy(
      rows,
      { field: "risk", descending: true },
      PERMISSION_RANKS,
    );
    expect(sorted[0].risk).toBe("high");
    expect(sorted[sorted.length - 1].risk).toBe("low");
  });
});

describe("assessRisk", () => {
  it.each([
    ["Sites.FullControl.All", "high"],
    ["Files.ReadWrite.All", "high"],
    ["Directory.Read.All", "high"],
    ["User.Read.All", "medium"],
    ["User.Read", "low"],
  ])("rates %s as %s", (scope, risk) => expect(assessRisk(scope)).toBe(risk));
});

describe("createCsv", () => {
  it("escapes quotes and neutralizes spreadsheet formulas", () => {
    expect(createCsv(["A"], [['=HYPERLINK("x")'], [3]])).toBe(
      '\uFEFF"A"\r\n"\'=HYPERLINK(""x"")"\r\n"3"\r\n',
    );
  });
});
