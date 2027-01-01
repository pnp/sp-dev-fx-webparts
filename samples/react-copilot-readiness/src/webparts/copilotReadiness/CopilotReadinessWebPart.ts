import * as React from 'react';
import * as ReactDom from 'react-dom';
import { Version } from '@microsoft/sp-core-library';
import {
  IPropertyPaneConfiguration,
  PropertyPaneChoiceGroup,
  PropertyPaneTextField,
  PropertyPaneSlider,
  PropertyPaneHorizontalRule,
  PropertyPaneLabel
} from '@microsoft/sp-property-pane';
import { BaseClientSideWebPart } from '@microsoft/sp-webpart-base';
import { ThemeProvider, IReadonlyTheme, ThemeChangedEventArgs } from '@microsoft/sp-component-base';

import * as strings from 'CopilotReadinessWebPartStrings';
import CopilotReadiness from './components/CopilotReadiness';
import { ICopilotReadinessProps } from './components/ICopilotReadinessProps';
import { SignalKey } from './models/IReadiness';
import { IReadinessService } from './services/IReadinessService';
import { SiteReadinessService } from './services/SiteReadinessService';
import { TenantReadinessService } from './services/TenantReadinessService';

export type Scope = 'site' | 'tenant';

export interface ICopilotReadinessWebPartProps {
  scope: Scope;
  governanceListUrl: string;
  wEveryone: number;
  wAnon: number;
  wUnlabeled: number;
  wGuests: number;
  wInherit: number;
  wStale: number;
  readyAt: number;
  attentionAt: number;
}

export default class CopilotReadinessWebPart extends BaseClientSideWebPart<ICopilotReadinessWebPartProps> {

  private _themeProvider: ThemeProvider;
  private _theme: IReadonlyTheme | undefined;
  private _reloadKey = 0;

  protected onInit(): Promise<void> {
    this._themeProvider = this.context.serviceScope.consume(ThemeProvider.serviceKey);
    this._theme = this._themeProvider.tryGetTheme();
    this._themeProvider.themeChangedEvent.add(this, this._onThemeChanged);
    return Promise.resolve();
  }

  private _onThemeChanged(args: ThemeChangedEventArgs): void {
    this._theme = args.theme;
    this.render();
  }

  /**
   * Build the data source for a given scope. Passed to the component as a stable
   * factory so the in-card Site/Tenant toggle resolves the RIGHT service live,
   * instead of being stuck on whatever the property-pane scope was at load.
   */
  private _serviceFor = (scope: Scope): IReadinessService => {
    return scope === 'tenant'
      ? new TenantReadinessService(this.context, this.properties.governanceListUrl)
      : new SiteReadinessService(this.context);
  };

  public render(): void {
    const weights: Record<SignalKey, number> = {
      everyone: this.properties.wEveryone,
      anon: this.properties.wAnon,
      unlabeled: this.properties.wUnlabeled,
      guests: this.properties.wGuests,
      inherit: this.properties.wInherit,
      stale: this.properties.wStale
    };

    const element: React.ReactElement<ICopilotReadinessProps> = React.createElement(
      CopilotReadiness,
      {
        resolveService: this._serviceFor,
        reloadKey: this._reloadKey,
        scope: this.properties.scope,
        weights,
        thresholds: {
          readyAt: this.properties.readyAt,
          attentionAt: this.properties.attentionAt
        },
        isDarkTheme: this._isDarkTheme(),
        hasTeamsContext: !!this.context.sdks.microsoftTeams,
        themeStyle: this._themeStyle()
      }
    );

    ReactDom.render(element, this.domElement);
  }

  private _isDarkTheme(): boolean {
    return !!this._theme && !!this._theme.isInverted;
  }

  /**
   * Map the section theme to the web part's CSS custom properties. Only slots the
   * theme actually provides are set; anything omitted falls back to the light
   * defaults declared in the SCSS, so a plain white section looks unchanged.
   */
  private _themeStyle(): React.CSSProperties {
    const vars: { [key: string]: string } = {};
    if (!this._theme) { return vars as React.CSSProperties; }

    const palette = this._theme.palette || {};
    const semantic = this._theme.semanticColors || {};
    const set = (name: string, value: string | undefined): void => {
      if (value) { vars[name] = value; }
    };

    set('--cr-ink', semantic.bodyText);
    set('--cr-ink-soft', palette.neutralSecondary);
    set('--cr-ink-faint', palette.neutralTertiary);
    set('--cr-surface', semantic.bodyBackground);
    set('--cr-surface-2', palette.neutralLighter);
    set('--cr-line', palette.neutralQuaternaryAlt || semantic.bodyDivider);
    set('--cr-track', palette.neutralLight);
    set('--cr-brand', palette.themePrimary);
    set('--cr-brand-soft', palette.themeLighterAlt);

    return vars as React.CSSProperties;
  }

  protected onPropertyPaneFieldChanged(propertyPath: string): void {
    // Force the component to re-fetch when the scope or governance list changes.
    if (propertyPath === 'scope' || propertyPath === 'governanceListUrl') {
      this._reloadKey++;
      this.render();
    }
  }

  protected onDispose(): void {
    if (this._themeProvider) {
      this._themeProvider.themeChangedEvent.remove(this, this._onThemeChanged);
    }
    ReactDom.unmountComponentAtNode(this.domElement);
  }

  protected get dataVersion(): Version {
    return Version.parse('1.0');
  }

  protected getPropertyPaneConfiguration(): IPropertyPaneConfiguration {
    const isTenant = this.properties.scope === 'tenant';
    return {
      pages: [
        {
          header: { description: strings.PropertyPaneDescription },
          groups: [
            {
              groupName: strings.ScopeGroupName,
              groupFields: [
                PropertyPaneChoiceGroup('scope', {
                  label: strings.ScopeFieldLabel,
                  options: [
                    { key: 'site', text: strings.ScopeSite },
                    { key: 'tenant', text: strings.ScopeTenant }
                  ]
                }),
                PropertyPaneTextField('governanceListUrl', {
                  label: strings.GovListLabel,
                  description: strings.GovListDescription,
                  disabled: !isTenant
                })
              ]
            },
            {
              groupName: strings.WeightsGroupName,
              groupFields: [
                PropertyPaneLabel('weightsNote', { text: strings.WeightsNote }),
                PropertyPaneSlider('wEveryone', { label: strings.SigEveryone, min: 0, max: 30, step: 1 }),
                PropertyPaneSlider('wAnon', { label: strings.SigAnon, min: 0, max: 30, step: 1 }),
                PropertyPaneSlider('wUnlabeled', { label: strings.SigUnlabeled, min: 0, max: 30, step: 1 }),
                PropertyPaneSlider('wGuests', { label: strings.SigGuests, min: 0, max: 30, step: 1 }),
                PropertyPaneSlider('wInherit', { label: strings.SigInherit, min: 0, max: 30, step: 1 }),
                PropertyPaneSlider('wStale', { label: strings.SigStale, min: 0, max: 30, step: 1 })
              ]
            },
            {
              groupName: strings.ThresholdsGroupName,
              groupFields: [
                PropertyPaneHorizontalRule(),
                PropertyPaneSlider('readyAt', { label: strings.ReadyAt, min: 60, max: 100, step: 1 }),
                PropertyPaneSlider('attentionAt', { label: strings.AttentionAt, min: 30, max: 79, step: 1 })
              ]
            }
          ]
        }
      ]
    };
  }
}
