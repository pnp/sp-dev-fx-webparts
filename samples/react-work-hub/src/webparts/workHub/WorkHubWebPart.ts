import * as React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DisplayMode, Version } from '@microsoft/sp-core-library';
import { type IPropertyPaneConfiguration, PropertyPaneTextField, PropertyPaneToggle } from '@microsoft/sp-property-pane';
import { BaseClientSideWebPart } from '@microsoft/sp-webpart-base';
import { spfi, SPFx } from '@pnp/sp';

import * as strings from 'WorkHubWebPartStrings';
import WorkHub from './components/WorkHub';
import type { IWorkHubProps } from './components/IWorkHubProps';
import type { IWorkHubLists } from './models/IWorkHubData';
import { WorkHubService } from './services/WorkHubService';

/** Query string flag that turns the full-screen shell off, e.g. WorkHub.aspx?sharepoint=1. */
export const SHAREPOINT_VIEW_PARAM: string = 'sharepoint';

export interface IWorkHubWebPartProps {
  /** Site that holds the three lists. Empty = the current site. */
  siteUrl: string;
  timesheetListTitle: string;
  supportListTitle: string;
  invoicesListTitle: string;
  /** In read mode, cover the whole browser window with the Work Hub shell. */
  fullScreen: boolean;
}

export default class WorkHubWebPart extends BaseClientSideWebPart<IWorkHubWebPartProps> {
  private _root: Root | undefined;

  public render(): void {
    const siteUrl: string = (this.properties.siteUrl || '').trim() || this.context.pageContext.web.absoluteUrl;
    const lists: IWorkHubLists = {
      timesheet: (this.properties.timesheetListTitle || '').trim(),
      support: (this.properties.supportListTitle || '').trim(),
      invoices: (this.properties.invoicesListTitle || '').trim()
    };
    const fullScreenWanted: boolean = this.properties.fullScreen !== false;
    const element: React.ReactElement<IWorkHubProps> = React.createElement(WorkHub, {
      // PnPjs: one SPFI per data source; the SPFx behavior adds the page's authentication and request digest.
      service: new WorkHubService(spfi(siteUrl).using(SPFx(this.context))),
      lists,
      sourceKey: [siteUrl, lists.timesheet, lists.support, lists.invoices].join('|'),
      // ?sharepoint=1 shows SharePoint's own UI (to use its Edit button); edit mode always shows it.
      fullScreen:
        fullScreenWanted &&
        this.displayMode === DisplayMode.Read &&
        !new URLSearchParams(window.location.search).has(SHAREPOINT_VIEW_PARAM),
      webUrl: this.context.pageContext.web.absoluteUrl,
      pageUrl: window.location.href.split(/[?#]/)[0],
      siteTitle: this.context.pageContext.web.title,
      userName: this.context.pageContext.user.displayName,
      userEmail: this.context.pageContext.user.email || this.context.pageContext.user.loginName
    });

    if (!this._root) {
      this._root = createRoot(this.domElement);
    }
    this._root.render(element);
  }

  protected onDisplayModeChanged(): void {
    // Switch between the full-screen app (read) and SharePoint's own editing UI (edit).
    this.render();
  }

  protected onDispose(): void {
    this._root?.unmount();
    this._root = undefined;
  }

  protected get dataVersion(): Version {
    return Version.parse('1.0');
  }

  protected get disableReactivePropertyChanges(): boolean {
    // Reload the lists once the editor selects Apply, not on every keystroke.
    return true;
  }

  private _validateSiteUrl(value: string): string {
    const v: string = (value || '').trim();
    return v === '' || /^https:\/\/[^\s/]+(\/\S*)?$/i.test(v) ? '' : strings.SiteUrlInvalid;
  }

  private _validateListTitle(value: string): string {
    return (value || '').trim() === '' ? strings.ListTitleRequired : '';
  }

  protected getPropertyPaneConfiguration(): IPropertyPaneConfiguration {
    return {
      pages: [
        {
          header: { description: strings.PropertyPaneDescription },
          groups: [
            {
              groupName: strings.DataGroupName,
              groupFields: [
                PropertyPaneTextField('siteUrl', {
                  label: strings.SiteUrlFieldLabel,
                  description: strings.SiteUrlFieldDescription,
                  onGetErrorMessage: this._validateSiteUrl.bind(this)
                }),
                PropertyPaneTextField('timesheetListTitle', {
                  label: strings.TimesheetListFieldLabel,
                  onGetErrorMessage: this._validateListTitle.bind(this)
                }),
                PropertyPaneTextField('supportListTitle', {
                  label: strings.SupportListFieldLabel,
                  onGetErrorMessage: this._validateListTitle.bind(this)
                }),
                PropertyPaneTextField('invoicesListTitle', {
                  label: strings.InvoicesListFieldLabel,
                  onGetErrorMessage: this._validateListTitle.bind(this)
                })
              ]
            },
            {
              groupName: strings.DisplayGroupName,
              groupFields: [
                PropertyPaneToggle('fullScreen', {
                  label: strings.FullScreenFieldLabel,
                  onText: strings.FullScreenOn,
                  offText: strings.FullScreenOff
                })
              ]
            }
          ]
        }
      ]
    };
  }
}
