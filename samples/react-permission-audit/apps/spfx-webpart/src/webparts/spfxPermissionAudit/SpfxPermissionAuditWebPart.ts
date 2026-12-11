import * as React from "react";
import { createRoot, type Root } from "react-dom/client";
import { Version, type ISPEventObserver } from "@microsoft/sp-core-library";
import {
  PropertyPaneTextField,
  PropertyPaneToggle,
  type IPropertyPaneConfiguration,
} from "@microsoft/sp-property-pane";
import { BaseClientSideWebPart } from "@microsoft/sp-webpart-base";
import {
  ThemeProvider,
  type IReadonlyTheme,
  type ThemeChangedEventArgs,
} from "@microsoft/sp-component-base";
import type { Theme } from "@fluentui/react-components";
import * as strings from "SpfxPermissionAuditWebPartStrings";
import {
  AuditApp,
  errorMessage,
  logError,
} from "@spfx-permission-audit/audit-ui";
import type { IAuditDataSource } from "../../models/Audit";
import { createAuditDataSource } from "../../services/createAuditDataSource";
import {
  createArmRequester,
  createGraphRequester,
  createSharePointRequester,
} from "../../services/requesters";
import { parseDefaultScopes } from "../../utils/permissions";
import {
  SPFxControlsProvider,
  resolveSharePointTheme,
} from "@spteck/spfx-react-controls/spfx";
import type { ISpfxPermissionAuditWebPartProps } from "../../models/WebPart";

export default class SpfxPermissionAuditWebPart extends BaseClientSideWebPart<ISpfxPermissionAuditWebPartProps> {
  private _root: Root | undefined;
  private _dataSource: IAuditDataSource | undefined;
  private _configurationError: string | undefined;
  private _disposed = false;
  private _formatter: Intl.DateTimeFormat | undefined;
  private _themeProvider: ThemeProvider | undefined;
  private _themeObserver: ISPEventObserver | undefined;
  private _themeChangedHandler:
    | ((args: ThemeChangedEventArgs) => void)
    | undefined;
  private _theme: Theme | undefined;
  private _legacyTheme: IReadonlyTheme | undefined;

  public render(): void {
    if (this._disposed) return;
    if (!this._root) this._root = createRoot(this.domElement);

    const element = React.createElement(AuditApp, {
      dataSource: this._dataSource,
      configurationError: this._configurationError,
      onRetryConfiguration: () => {
        this._configure().catch((error) => logError("Configuration", error));
      },
      formatDate: (value: Date | string) =>
        this._formatter!.format(
          typeof value === "string" ? new Date(value) : value,
        ),
    });

    this._root.render(
      React.createElement(
        "div",
        { className: "spfxPermissionAudit" },
        React.createElement(
          SPFxControlsProvider,
          { context: this.context as never, theme: this._theme },
          element,
        ),
      ),
    );
  }

  protected async onInit(): Promise<void> {
    this._formatter = new Intl.DateTimeFormat(
      this.context.pageContext.cultureInfo.currentCultureName || undefined,
      { dateStyle: "medium", timeStyle: "short" },
    );
    // Instances added before the Function App scan existed don't have this property.
    this.properties.scanFunctionApps ??= true;

    // Initialize ThemeProvider and subscribe to theme changes
    this._themeProvider = this.context.serviceScope.consume(
      ThemeProvider.serviceKey,
    );
    this._readTheme();
    this._subscribeToThemeChanges();

    await this._configure();
  }

  /** Reads the scoped theme from the SPFx ThemeProvider */
  private _readTheme(): void {
    if (!this._themeProvider) {
      return;
    }

    this._legacyTheme = this._themeProvider.tryGetTheme();
    this._theme = resolveSharePointTheme(
      this._themeProvider.tryGetThemeV2(),
      this._legacyTheme,
    );
  }

  private _subscribeToThemeChanges(): void {
    const themeProvider = this._themeProvider;
    if (!themeProvider) {
      return;
    }

    const observer: ISPEventObserver = {
      instanceId: this.context.instanceId,
      componentId: this.context.manifest.id,
      get isDisposed(): boolean {
        return false;
      },
      dispose: (): void => undefined,
    };

    const handleThemeChanged = (args: ThemeChangedEventArgs): void => {
      this._legacyTheme = args.theme;
      this._theme = resolveSharePointTheme(args.themeV2, args.theme);
      if (!this._disposed) {
        this.render();
      }
    };

    themeProvider.themeChangedEvent.add(observer, handleThemeChanged);
    this._themeObserver = observer;
    this._themeChangedHandler = handleThemeChanged;
  }

  private async _configure(): Promise<void> {
    if (this._disposed) return;
    this._configurationError = undefined;
    try {
      const [graph, arm] = await Promise.all([
        createGraphRequester(this.context.msGraphClientFactory),
        this.properties.scanFunctionApps
          ? createArmRequester(this.context.aadHttpClientFactory)
          : undefined,
      ]);
      this._dataSource = createAuditDataSource({
        graph,
        sharePoint: createSharePointRequester(this.context.spHttpClient),
        arm,
        webAbsoluteUrl: this.context.pageContext.web.absoluteUrl,
        tenantId: this.context.pageContext.aadInfo.tenantId.toString(),
        accountName: this.context.pageContext.user.loginName,
        settings: {
          includeSiteCatalogs: this.properties.includeSiteCatalogs !== false,
          additionalDefaultScopes: parseDefaultScopes(
            this.properties.additionalDefaultScopes,
          ),
        },
      });
    } catch (error) {
      logError("Configuration", error);
      this._dataSource = undefined;
      this._configurationError = errorMessage(error);
    }
    if (!this._disposed) this.render();
  }

  protected get disableReactivePropertyChanges(): boolean {
    return true;
  }

  protected onAfterPropertyPaneChangesApplied(): void {
    this._configure().catch((error) => logError("Configuration", error));
  }

  protected onDispose(): void {
    if (
      this._themeProvider &&
      this._themeObserver &&
      this._themeChangedHandler
    ) {
      this._themeProvider.themeChangedEvent.remove(
        this._themeObserver,
        this._themeChangedHandler,
      );
    }
    this._themeObserver = undefined;
    this._themeChangedHandler = undefined;
    this._themeProvider = undefined;

    this._disposed = true;
    this._root?.unmount();
    this._root = undefined;
  }

  protected get dataVersion(): Version {
    return Version.parse("1.0");
  }

  protected getPropertyPaneConfiguration(): IPropertyPaneConfiguration {
    return {
      pages: [
        {
          header: { description: strings.PropertyPaneDescription },
          groups: [
            {
              groupName: strings.ScanGroupName,
              groupFields: [
                PropertyPaneToggle("includeSiteCatalogs", {
                  label: strings.IncludeSiteCatalogsLabel,
                  onText: strings.Ui.Yes,
                  offText: strings.Ui.No,
                }),
                PropertyPaneToggle("scanFunctionApps", {
                  label: strings.ScanFunctionAppsLabel,
                  onText: strings.Ui.Yes,
                  offText: strings.Ui.No,
                }),
                PropertyPaneTextField("additionalDefaultScopes", {
                  label: strings.AdditionalDefaultsLabel,
                  description: strings.AdditionalDefaultsDescription,
                  multiline: true,
                  rows: 6,
                  placeholder: "Microsoft Graph, Bookings.Read.All",
                }),
              ],
            },
          ],
        },
      ],
    };
  }
}
