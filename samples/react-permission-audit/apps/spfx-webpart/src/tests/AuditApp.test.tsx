jest.mock("@microsoft/sp-core-library", () => ({ Log: { error: jest.fn() } }));
jest.mock("@spteck/spfx-react-controls/spfx", () => ({
  useSPFxTheme: jest.fn(() => undefined),
}));
import * as React from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { webLightTheme } from "@fluentui/react-components";
import { useSPFxTheme } from "@spteck/spfx-react-controls/spfx";
import type { IAuditDataSource, IAuditSnapshot } from "../models/Audit";
import { buildPermissionRows, parseScopesNote } from "../utils/permissions";
import { buildFunctionAppRows } from "../utils/functionApps";
import { AuditApp, type AuditVariant } from "@spfx-permission-audit/audit-ui";

const app = {
  key: "a1",
  catalogUrl: "https://contoso.sharepoint.com/sites/appcatalog",
  catalogKind: "tenant" as const,
  fileName: "directory.sppkg",
  title: "Local IT Directory",
  version: "1.0.0.0",
  productId: "",
  enabled: true,
  deployed: true,
  tenantWide: false,
  itemUrl:
    "https://contoso.sharepoint.com/sites/appcatalog/AppCatalog/Forms/DispForm.aspx?ID=1",
  declarations: parseScopesNote("Microsoft Graph, User.Read"),
};

const permissions = buildPermissionRows({
  grants: [
    {
      id: "g1",
      resourceId: "graph",
      consentType: "AllPrincipals",
      scope: "User.Read Sites.FullControl.All",
    },
  ],
  resources: new Map([
    [
      "graph",
      {
        id: "graph",
        appId: "graph-app",
        displayName: "Microsoft Graph",
        aliases: [],
        isMicrosoft: true,
        scopes: {},
      },
    ],
  ]),
  apps: [app],
  defaults: [],
});

const snapshot: IAuditSnapshot = {
  principal: {
    id: "spfx-sp",
    appId: "08e18876-6177-487e-b8b5-cf950c1e598c",
    displayName: "SharePoint Online Web Client Extensibility",
  },
  permissions,
  apps: [app],
  catalogs: [],
  functionApps: {
    apps: buildFunctionAppRows({
      configs: [
        {
          id: "/subscriptions/s1/resourceGroups/rg/providers/Microsoft.Web/sites/graph-proxy",
          name: "graph-proxy",
          isSlot: false,
          subscriptionId: "s1",
          subscription: "Production",
          resourceGroup: "rg",
          state: "Running",
          hostNames: ["graph-proxy.azurewebsites.net"],
          entraAuth: true,
          clientId: "graph-app",
          audiences: [],
          allowedApplications: ["legacy-spfx-app"],
          allowsAnonymous: false,
          corsOrigins: ["https://contoso.sharepoint.com"],
        },
      ],
      permissions,
      spfxAppId: "08e18876-6177-487e-b8b5-cf950c1e598c",
      sharePointOrigin: "https://contoso.sharepoint.com",
      tenantId: "tenant",
    }),
  },
  issues: [],
  loadedAt: new Date(0),
};

function createDataSource(allowed: boolean): IAuditDataSource {
  return {
    checkAccess: jest.fn().mockResolvedValue({
      allowed,
      accountName: "admin@contoso.com",
      roles: allowed ? ["SharePoint Administrator"] : [],
    }),
    loadSnapshot: jest.fn().mockResolvedValue(snapshot),
  };
}

function renderApp(allowed: boolean): IAuditDataSource {
  const dataSource = createDataSource(allowed);
  render(
    <AuditApp
      dataSource={dataSource}
      onRetryConfiguration={jest.fn()}
      formatDate={() => "today"}
    />,
  );
  return dataSource;
}

describe("AuditApp", () => {
  beforeAll(() => {
    globalThis.ResizeObserver ??= class {
      public observe(): void {}
      public unobserve(): void {}
      public disconnect(): void {}
    } as unknown as typeof ResizeObserver;
  });

  it("opens the SPFx applications drawer when a permission is selected", async () => {
    renderApp(true);
    const row = await screen.findByText("User.Read");
    await act(async () => {
      fireEvent.click(row);
    });
    // The full app render (access check + snapshot + table) can exceed the
    // default 1s waitFor timeout when the machine is under parallel load.
    const drawer = await screen.findByRole("dialog", undefined, {
      timeout: 5000,
    });
    expect(
      within(drawer).getByText("SPFx applications using this permission"),
    ).toBeTruthy();
    expect(within(drawer).getByText("Local IT Directory")).toBeTruthy();
  });

  it("filters to undeclared permissions from the summary card", async () => {
    renderApp(true);
    await screen.findByText("User.Read");
    fireEvent.click(screen.getByRole("button", { name: "Not requested: 1" }));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(screen.queryByText("User.Read")).toBeNull();
    expect(screen.getByText("Sites.FullControl.All")).toBeTruthy();
  });

  it("switches to SPFx applications from the left navigation", async () => {
    renderApp(true);
    await screen.findByText("User.Read");
    fireEvent.click(screen.getByRole("button", { name: "Expand navigation" }));
    const navigation = await screen.findByRole("dialog", {
      name: "Navigation",
    });
    await act(async () => {
      fireEvent.click(within(navigation).getByText("SPFx applications"));
    });
    expect(
      await screen.findByRole("heading", { name: "SPFx applications" }),
    ).toBeTruthy();
    expect(screen.getByText("directory.sppkg")).toBeTruthy();
  });

  it("shows why a Function App blocks SPFx calls to its API", async () => {
    renderApp(true);
    await screen.findByText("User.Read");
    fireEvent.click(screen.getByRole("button", { name: "Expand navigation" }));
    const navigation = await screen.findByRole("dialog", {
      name: "Navigation",
    });
    await act(async () => {
      fireEvent.click(within(navigation).getByText("Azure Function Apps"));
    });
    expect(
      screen.getByRole("button", { name: "Blocking SPFx: 1" }),
    ).toBeTruthy();
    await act(async () => {
      fireEvent.click(await screen.findByText("graph-proxy"));
    });
    const drawer = await screen.findByRole("dialog");
    expect(
      within(drawer).getByText(
        /The SPFx client \(08e18876-6177-487e-b8b5-cf950c1e598c\) isn't in the allowed client applications/,
      ),
    ).toBeTruthy();
    expect(
      within(drawer).getByRole("link", { name: /Open in Azure portal/ }),
    ).toBeTruthy();
  });

  it("opens the full audit on the overview tile the user selects", async () => {
    const dataSource = createDataSource(true);
    const onExpand = jest.fn();
    const app = (variant: AuditVariant): React.ReactElement => (
      <AuditApp
        dataSource={dataSource}
        onRetryConfiguration={jest.fn()}
        formatDate={() => "today"}
        variant={variant}
        onExpand={onExpand}
      />
    );
    const { rerender } = render(app("overview"));
    fireEvent.click(
      await screen.findByRole("button", { name: "Not requested: 1" }),
    );
    expect(onExpand).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("User.Read")).toBeNull();
    await act(async () => {
      rerender(app("workspace"));
    });
    expect(await screen.findByText("Sites.FullControl.All")).toBeTruthy();
    expect(screen.queryByText("User.Read")).toBeNull();
    expect(dataSource.loadSnapshot).toHaveBeenCalledTimes(1);
  });

  it("shows the requested permission's details in the overview", async () => {
    const onExpand = jest.fn();
    render(
      <AuditApp
        dataSource={createDataSource(true)}
        onRetryConfiguration={jest.fn()}
        formatDate={() => "today"}
        variant="overview"
        onExpand={onExpand}
        initialState={{
          focus: { intent: "permissionUsage", permission: "User.Read" },
        }}
      />,
    );
    const card = await screen.findByRole("article", { name: "User.Read" });
    expect(within(card).getByText("Local IT Directory")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Open in full audit" }));
    expect(onExpand).toHaveBeenCalledTimes(1);
  });

  it("never loads permissions for non-administrators", async () => {
    const dataSource = renderApp(false);
    expect(
      await screen.findByText("You don't have access to this audit"),
    ).toBeTruthy();
    expect(dataSource.loadSnapshot).not.toHaveBeenCalled();
  });

  it("keeps the SharePoint brand but uses the default Fluent UI 9 neutral tokens", async () => {
    // The v8 palette shim maps colorNeutralForeground3 to the light neutralTertiary.
    (useSPFxTheme as jest.Mock).mockReturnValue({
      theme: {
        ...webLightTheme,
        colorNeutralForeground3: "#a19f9d",
        colorBrandBackground: "#002f87",
      },
    });
    try {
      renderApp(false);
      await screen.findByText("You don't have access to this audit");
      const css = Array.from(document.styleSheets)
        .flatMap((sheet) => Array.from(sheet.cssRules))
        .map((rule) => rule.cssText)
        .join("\n");
      expect(css).toContain(
        `--colorNeutralForeground3: ${webLightTheme.colorNeutralForeground3}`,
      );
      expect(css).toContain("--colorBrandBackground: #002f87");
    } finally {
      (useSPFxTheme as jest.Mock).mockReturnValue(undefined);
    }
  });
});
