import * as React from 'react';
import * as ReactDom from 'react-dom';
import { Version } from '@microsoft/sp-core-library';
import {
  type IPropertyPaneConfiguration,
  PropertyPaneTextField,
  PropertyPaneToggle,
  PropertyPaneDropdown,
  PropertyPaneSlider,
  PropertyPaneLabel
} from '@microsoft/sp-property-pane';
import { BaseClientSideWebPart } from '@microsoft/sp-webpart-base';
import { IReadonlyTheme } from '@microsoft/sp-component-base';

import * as strings from 'MySharedContentWebPartStrings';
import MySharedContent from './components/MySharedContent';
import { IMySharedContentProps } from './components/IMySharedContentProps';
import { SharingService, IGraphClient } from './services/SharingService';
import { IStandardWebPartProps, computeFrameStyle, shouldShowTitle, standardPaneFields } from '../shared/standardProps';

export interface IMySharedContentWebPartProps extends IStandardWebPartProps {
  title: string;
  scope: string;             // onedrive | onedriveShared
  includeSharePoint: boolean; // also scan the host site and followed SharePoint sites
  externalOnly: boolean;     // list only items reachable by external people
  showInsight: boolean;      // show the one-line plain-language insight
  maxItems: number;          // most items to list
  showTenantTool: boolean;   // show the footer link to the tenant-wide scan tool
  tenantToolLabel: string;   // link text for the tenant-wide tool
  tenantToolUrl: string;     // link target for the tenant-wide tool
}

export default class MySharedContentWebPart extends BaseClientSideWebPart<IMySharedContentWebPartProps> {

  private _accent: string = '#0f6cbd';
  private _service: SharingService | undefined = undefined;

  protected onInit(): Promise<void> {
    return super.onInit().then(() => {
      const myEmail = (this.context.pageContext.user.email || this.context.pageContext.user.loginName || '').toLowerCase();
      this._service = new SharingService(
        () => this.context.msGraphClientFactory.getClient('3') as unknown as Promise<IGraphClient>,
        myEmail,
        this.context.pageContext.web.absoluteUrl
      );
    });
  }

  public render(): void {
    const maxItems = typeof this.properties.maxItems === 'number' && this.properties.maxItems > 0 ? this.properties.maxItems : 25;

    const element: React.ReactElement<IMySharedContentProps> = React.createElement(
      MySharedContent,
      {
        title: this.properties.title || 'My shared content',
        showTitle: shouldShowTitle(this.properties),
        frameStyle: computeFrameStyle(this.properties, this._accent),
        accent: this._accent,
        service: this._service,
        scope: this.properties.scope || 'onedrive',
        includeSharePoint: this.properties.includeSharePoint !== false,
        externalOnly: this.properties.externalOnly === true,
        showInsight: this.properties.showInsight !== false,
        maxItems: maxItems,
        showTenantTool: this.properties.showTenantTool !== false,
        tenantToolLabel: this.properties.tenantToolLabel || 'User Access Explorer',
        tenantToolUrl: this.properties.tenantToolUrl || 'https://github.com/gvijaikumar9/UserAccessExplorer'
      }
    );
    ReactDom.render(element, this.domElement);
  }

  private _safeRender(): void {
    if (this.domElement && this.properties) { this.render(); }
  }

  protected onPropertyPaneFieldChanged(path: string): void {
    if (path === 'backgroundMode' || path === 'scope' || path === 'externalOnly') {
      this.context.propertyPane.refresh();
    }
    this._safeRender();
  }

  protected onThemeChanged(currentTheme: IReadonlyTheme | undefined): void {
    if (!currentTheme) { return; }
    if (currentTheme.palette && currentTheme.palette.themePrimary) {
      this._accent = currentTheme.palette.themePrimary;
    }
    this._safeRender();
  }

  protected onDispose(): void {
    ReactDom.unmountComponentAtNode(this.domElement);
  }

  protected get dataVersion(): Version {
    return Version.parse('1.0');
  }

  private _resetToDefault(): void {
    this.properties.title = 'My shared content';
    this.properties.scope = 'onedrive';
    this.properties.includeSharePoint = true;
    this.properties.externalOnly = false;
    this.properties.showInsight = true;
    this.properties.maxItems = 25;
    this.properties.showTenantTool = true;
    this.properties.tenantToolLabel = 'User Access Explorer';
    this.properties.tenantToolUrl = 'https://github.com/gvijaikumar9/UserAccessExplorer';
    this.properties.showTitle = true;
    this.properties.showBorder = false;
    this.properties.backgroundMode = 'transparent';
    this.properties.backgroundColor = '#eef3f8';
    this.context.propertyPane.refresh();
    this._safeRender();
  }

  protected getPropertyPaneConfiguration(): IPropertyPaneConfiguration {
    return {
      pages: [
        {
          header: { description: strings.PropertyPaneDescription },
          groups: [
            {
              groupName: strings.AppearanceGroupName,
              groupFields: [
                PropertyPaneTextField('title', { label: strings.TitleFieldLabel }),
                PropertyPaneToggle('showInsight', { label: strings.ShowInsightLabel, onText: 'Shown', offText: 'Hidden' })
              ]
            },
            {
              groupName: strings.DataGroupName,
              groupFields: [
                PropertyPaneDropdown('scope', {
                  label: strings.ScopeFieldLabel,
                  options: [
                    { key: 'onedrive', text: 'My OneDrive' },
                    { key: 'onedriveShared', text: 'My OneDrive and files I shared' }
                  ]
                }),
                PropertyPaneToggle('includeSharePoint', { label: strings.IncludeSharePointLabel, onText: 'Included', offText: 'OneDrive only' }),
                PropertyPaneToggle('externalOnly', { label: strings.ExternalOnlyLabel, onText: 'External only', offText: 'All broad sharing' }),
                PropertyPaneSlider('maxItems', { label: strings.MaxItemsLabel, min: 5, max: 100, step: 5 }),
                PropertyPaneLabel('fieldHint', { text: strings.FieldHint })
              ]
            },
            {
              groupName: strings.TenantToolGroupName,
              groupFields: [
                PropertyPaneToggle('showTenantTool', { label: strings.ShowTenantToolLabel, onText: 'Shown', offText: 'Hidden' }),
                PropertyPaneTextField('tenantToolLabel', { label: strings.TenantToolLabelLabel }),
                PropertyPaneTextField('tenantToolUrl', { label: strings.TenantToolUrlLabel })
              ]
            },
            {
              groupName: 'Container',
              groupFields: standardPaneFields(this.properties.backgroundMode || 'transparent', () => this._resetToDefault())
            }
          ]
        }
      ]
    };
  }
}
