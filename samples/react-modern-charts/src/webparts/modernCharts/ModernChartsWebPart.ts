import * as React from 'react';
import * as ReactDom from 'react-dom';
import { Version } from '@microsoft/sp-core-library';
import { BaseClientSideWebPart } from "@microsoft/sp-webpart-base";
import {
  IPropertyPaneConfiguration,
  PropertyPaneButton,
  IPropertyPaneDropdownOption,
  IPropertyPaneGroup,
  PropertyPaneDropdown,
  PropertyPaneSlider,
  PropertyPaneTextField
} from "@microsoft/sp-property-pane";
import * as strings from 'modernChartsStrings';
import ModernCharts from './components/ModernCharts';
import { IModernChartsProps } from './IModernChartsWebPartProps';
import { MChart } from './IModernChartsWebPartProps';
import { IModernChartsWebPartProps } from './IModernChartsWebPartProps';
import { ChartConfiguration, ICalculatedChartData, IFieldProperty } from './IModernChartsWebPartProps';
import ChartOptions from './ChartOptions';
import {
  SPHttpClient,
  SPHttpClientResponse
} from '@microsoft/sp-http';

export interface ISPLists {
  value: ISPList[];
}

export interface ISPList {
  Title: string;
  Id: string;
}

export interface ISPSite {
  Title: string;
  Url: string;
}

export interface ISPSites {
  value: ISPSite[];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ISPListItem = Record<string, any>;

export interface ISPListItems {
  value: ISPListItem[];
}

export interface ISPField {
  InternalName: string;
  Title: string;
  TypeAsString: string;
}

export interface ISPFields {
  value: ISPField[];
}

/** Shape of a SharePoint managed metadata (taxonomy) field value. */
interface ITaxonomyFieldValue {
  TermGuid: string;
}

/** Returns true when a value is null or undefined (equivalent of `value == null`). */
function isNullOrUndefined(value: unknown): boolean {
  return value === null || value === undefined;
}

/** Equivalent of the loose `oldValue != newValue` check for property pane values (null and undefined are treated as equal). */
function valuesDiffer(a: unknown, b: unknown): boolean {
  return !(a === b || (isNullOrUndefined(a) && isNullOrUndefined(b)));
}

/** Mirrors the loose-equality semantics of `value == ""` for JSON-deserialized SharePoint values. */
function isLooselyEmpty(value: unknown): boolean {
  switch (typeof value) {
    case 'string':
      return value === '';
    case 'number':
      return value === 0;
    case 'boolean':
      return value === false;
    case 'object':
      return value !== null && String(value) === '';
    default:
      return false;
  }
}

export type { IFieldProperty } from './IModernChartsWebPartProps';


export default class ModernChartsWebPart extends BaseClientSideWebPart<IModernChartsWebPartProps> {


  // Columns Enable / Disable
  private colsDisabled: boolean = true;
  private listDisabled: boolean = true;
  private urlTextDisabled: boolean = true;

  //Property Dropdown Options
  private _chartThemeOptions: IPropertyPaneDropdownOption[] = [];
  private _siteOptions: IPropertyPaneDropdownOption[] = [];
  private _dropdownOptions: IPropertyPaneDropdownOption[] = [];
  private _columnOptions: IPropertyPaneDropdownOption[] = [];
  private _ListColumnOptions: Array<IPropertyPaneDropdownOption> = [];
  private _chartSizeOptions: IPropertyPaneDropdownOption[] = [
    { key: 3, text: 'Small' },
    { key: 6, text: 'Medium' },
    { key: 9, text: 'Medium-Large' },
    { key: 12, text: 'Large' }
  ];
  private _chartTypeOptions: IPropertyPaneDropdownOption[] = [
    { key: 'bar', text: 'Bar' },
    { key: 'horizontalbar', text: 'Horizontal Bar' },
    { key: 'doughnut', text: 'Doughnut' },
    { key: 'line', text: 'Line' },
    { key: 'pie', text: 'Pie' },
    { key: 'polar', text: 'Polar' },
    { key: 'radar', text: 'Radar' }
  ];
  private _chartColActions: IPropertyPaneDropdownOption[] = [
    { key: 'average', text: 'Average' },
    { key: 'count', text: 'Count' },
    { key: 'sum', text: 'Sum' }
  ];


  private defaultOptions: Object = {
    legend: {
      display: false,
      layout: {
        padding: 10
      },
      position: 'bottom',
      labels: {
        fontColor: 'rgba(100, 100, 100, 1.0)'
      }
    }
  };

  public defaultChartConfig(chartDesc: string): ChartConfiguration {
    const defConfig: ChartConfiguration = {
      title: 'Chart Title',
      description: chartDesc,
      type: 'doughnut',
      list: undefined,
      dataurl: this.context.pageContext.web.absoluteUrl,
      url: this.context.pageContext.web.absoluteUrl,
      other: true,
      dataUrlDisabled: true,
      colsDisabled: true,
      listsDisabled: false,
      col1: '',
      col2: '',
      act: '',
      unique: '',
      size: 12,
      options: ChartOptions.Options(),
      columns: [],
      lists: this.properties.listOptions,
      theme: "Random",
      bgColors: ChartOptions.RandomColors().bgColors,
      hoverColors: ChartOptions.RandomColors().bgColors
    };

    return defConfig;
  }

  public render(): void {
    //Initialize first demo chart
    if (!this.properties.state) {
      this.properties.state = true;
      this.properties.firstLoad = true;
      this.properties.numCharts = 1;
      this.properties.chartConfig = [];
      this.properties.chartConfig.push(this.defaultChartConfig('Demo Chart, Edit Web Part to Customize'));
    }
    this.getChartData();
  }

  protected onDispose(): void {
    ReactDom.unmountComponentAtNode(this.domElement);
  }

  protected get dataVersion(): Version {
    return Version.parse('1.0');
  }

  private getChartData(): void {
    const _chartData: Array<MChart> = [];
    let _count = 0;
    this.properties.chartConfig.forEach((cfg, i) => {
      if (!isNullOrUndefined(cfg.list)) {
        this.getData(cfg).then((response) => {
          const chart = this.calculateData(response.value, cfg);
          const _chart: MChart = { data: chart.data, labels: chart.labels, config: cfg, key: i };
          _chartData[i] = _chart;
          if (++_count === this.properties.chartConfig.length) { this.getCharts(_chartData); }
        }).catch((error: Error) => {
          this.context.statusRenderer.renderError(this.domElement, error);
        });
      } else {
        const _chart: MChart = { data: ChartOptions._sampleData, labels: ChartOptions._sampleCols, config: cfg, key: i };
        _chartData[i] = _chart;
        if (++_count === this.properties.chartConfig.length) { this.getCharts(_chartData); }
      }
    });
  }

  private getCharts(charts: Array<MChart>): void {
    const chartArea: React.ReactElement<IModernChartsProps> = React.createElement(
      ModernCharts, {
      description: this.properties.description,
      title: this.properties.description,
      state: this.properties.state,
      config: {},
      context: this.context,
      data: {},
      charts: charts
    });
    ReactDom.render(chartArea, this.domElement);
  }

  private calculateData(data: ISPListItem[], config: ChartConfiguration): ICalculatedChartData {
    let values: Array<number> = [];
    const labels = this.getUnique(data, config);
    const dataVal: Array<Array<unknown>> = this.getValues(data, labels.unique, config);

    switch (config.act) {
      case 'sum':
        dataVal.forEach((vals, i) => {
          values[i] = 0;
          vals.forEach((val) => {
            values[i] += parseFloat(String(val));
          });
        });
        break;
      case 'average':
        dataVal.forEach((vals, i) => {
          values[i] = 0;
          vals.forEach((val) => {
            values[i] += parseFloat(String(val));
          });
          if (values[i] !== 0) {
            values[i] = values[i] / vals.length;
          }
        });
        break;
      case 'count':
        dataVal.forEach((vals) => {
          values.push(vals.length);
        });
        break;
      default:
        values = [100, 250, 90, 300];
        break;
    }
    return { data: values, labels: labels.labels };
  }

  private getUnique(data: ISPListItem[], config: ChartConfiguration): { unique: unknown[]; labels: string[] } {
    const chLabels: { unique: unknown[]; labels: string[] } = { unique: [], labels: [] };
    data.forEach((item) => {
      const uniqueItem = item[config.unique];
      const isTaxonomyField = item[config.unique].hasOwnProperty('TermGuid');
      const isNewValue = isTaxonomyField
        ? !chLabels.unique.some(field => (field as ITaxonomyFieldValue).TermGuid === uniqueItem.TermGuid)
        : chLabels.unique.indexOf(uniqueItem) === -1;

      if (isNewValue && !isNullOrUndefined(uniqueItem) && !isLooselyEmpty(uniqueItem)) {
        chLabels.unique.push(uniqueItem);
        //if term use VAlue
        chLabels.labels.push(this.getLabel(item, config.col1));
      }
    });
    return chLabels;
  }

  private getLabel(item: ISPListItem, col: string): string {
    if (!!item[col] && !!item[col].WssId && !!item.TaxCatchAll && item.TaxCatchAll.length > 0) {
      //Filter because you can have more Fields from this type to select the right value
      const wssid: number = item[col].WssId;
      const terms = (item.TaxCatchAll).filter((x: { ID: number; Term: string }) => x.ID === wssid);
      if (!!terms && terms.length > 0) {
        return terms[0].Term;
      }
      return 'TermLabel not Found';
    }
    //TODO HyperLink
    //lookup user

    return item[col];
  }

  private getValues(data: ISPListItem[], unique: unknown[], config: ChartConfiguration): Array<Array<unknown>> {
    const values: Record<string, unknown[]> = {};
    const vals: Array<Array<unknown>> = [[]];
    unique.forEach((col, i) => {
      values[String(col)] = [];
      vals[i] = [];
      data.forEach((item, _i) => {
        if (item[config.unique].hasOwnProperty('TermGuid') ? item[config.unique].TermGuid === (col as ITaxonomyFieldValue).TermGuid : item[config.unique] === col) {
          vals[i].push(item[config.col2]);
        }
      });
    });
    return vals;
  }

  protected onPropertyPaneFieldChanged(propertyPath: string, oldValue: unknown, newValue: unknown): void {
    let pPath = propertyPath;
    const pPathInd = parseInt(propertyPath[12], 10);

    if (pPath === 'numCharts' && valuesDiffer(oldValue, newValue)) {
      const newCount = Number(newValue);
      if (this.properties.chartConfig.length < newCount) {
        while (this.properties.chartConfig.length < newCount) {
          this.properties.chartConfig.push(this.defaultChartConfig('Chart Description'));
        }
      } else if (this.properties.chartConfig.length > newCount) {
        while (newCount < this.properties.chartConfig.length) {
          this.properties.chartConfig.pop();
        }
      }
    }

    if (propertyPath.indexOf('[') !== -1) {
      pPath = propertyPath.substring(16).replace('\"]', '');
    }
    if (pPath === 'url' && newValue === 'other' && valuesDiffer(oldValue, newValue)) {
      this.urlTextDisabled = false;
      this.properties.chartConfig[pPathInd].dataUrlDisabled = false;
      this.properties.chartConfig[pPathInd].dataurl = oldValue as string;
    }
    if (pPath === 'url' && newValue !== 'other' && valuesDiffer(oldValue, newValue)) {
      this.properties.chartConfig[pPathInd].dataurl = newValue as string;
      this.properties.chartConfig[pPathInd].dataUrlDisabled = true;
    }
    if ((pPath === 'url' && valuesDiffer(newValue, oldValue)) || (pPath === 'dataurl' && valuesDiffer(newValue, oldValue))) {
      this._updateListTitles(newValue as string, this.properties.chartConfig[pPathInd]);
      this.properties.chartConfig[pPathInd].other = true;
      this.properties.state = true;
    }
    if (pPath === 'list' && valuesDiffer(newValue, oldValue)) {
      const siteUrl = this.properties.chartConfig[pPathInd].dataurl;
      this._updateListColumns(siteUrl, newValue as string, this.properties.chartConfig[pPathInd]);
      this.properties.chartConfig[pPathInd].colsDisabled = false;
    }
    if (pPath === 'theme' && valuesDiffer(newValue, oldValue)) {
      const newTheme = ChartOptions.RandomColors();
      this.properties.chartConfig[pPathInd].bgColors = newTheme.bgColors;
      this.properties.chartConfig[pPathInd].hoverColors = newTheme.hoverColors;
    }
    if (pPath === 'col1' && valuesDiffer(newValue, oldValue)) {
      this.properties.chartConfig[pPathInd].hasTaxField = false;
      if (!!newValue
        && !!this.properties.chartConfig[pPathInd].columns
        && this.properties.chartConfig[pPathInd].columns.length > 0
      ) {
        const selects = this.properties.chartConfig[pPathInd].columns.filter(f => f.key === newValue);
        if (selects.length > 0) {
          const selected = selects[0];

          this.properties.chartConfig[pPathInd].hasTaxField = selected.fieldtype === 'TaxonomyFieldType';
        }
      }
    }
    //col1
    this.context.propertyPane.refresh();
    this.render();
  }

  protected onPropertyPaneConfigurationStart(): void {

    if (this.properties.firstLoad || (this.properties.chartConfig[0].columns ?? []).length <= 0 || (this.properties.chartConfig[0].list || '').length <= 0) {
      this.context.statusRenderer.displayLoadingIndicator(this.domElement, 'First Time Configuration');

      this.properties.firstLoad = false;
      this._getSiteRootWeb()
        .then((response0) => this._getSites(response0.Url))
        .then((response) => {
          const sites: IPropertyPaneDropdownOption[] = [];
          sites.push({ key: this.context.pageContext.web.absoluteUrl, text: 'This Site' });
          sites.push({ key: 'other', text: 'Other Site (Specify Url)' });
          for (const item of response.value ?? []) {
            if (this.context.pageContext.web.absoluteUrl !== item.Url) {
              sites.push({ key: item.Url, text: item.Title });
            }
          }
          this._siteOptions = sites;
          this.properties.siteOptions = sites;

          return this._getListTitles(this.properties.chartConfig[0].dataurl);
        })
        .then((response2) => {
          this.properties.listOptions = (response2.value ?? []).map((list: ISPList) => {
            return {
              key: list.Title,
              text: list.Title
            };
          });
          this.properties.chartConfig[0].lists = this.properties.listOptions;
          const listName = this.properties.chartConfig[0].list;
          if (!listName) {
            return Promise.resolve<ISPFields>({ value: [] });
          }
          return this._getListColumns(listName, this.properties.chartConfig[0].dataurl);
        })
        .then((response3) => {
          const col: IFieldProperty[] = [];
          for (const item of response3.value ?? []) {
            col.push({ key: item.InternalName, text: item.Title, fieldtype: item.TypeAsString });
          }
          this._columnOptions = col;
          if (col.length > 0) {
            this.properties.chartConfig[0].columns = col;
          }
          this.colsDisabled = false;
          this.listDisabled = false;
          this.context.propertyPane.refresh();
          this.context.statusRenderer.clearLoadingIndicator(this.domElement);
          this.render();
        })
        .catch((error: Error) => {
          this.context.statusRenderer.clearLoadingIndicator(this.domElement);
          this.context.statusRenderer.renderError(this.domElement, error);
        });
    }
  }

  protected getPropertyPaneConfiguration(): IPropertyPaneConfiguration {
    const columnPropertyOptions: IPropertyPaneGroup[] = [
      {
        groupName: 'General Options',
        groupFields: [
          PropertyPaneTextField('description', {
            label: 'Web Part Title'
          }),
          PropertyPaneSlider('numCharts', {
            label: 'Number of Charts',
            min: 1,
            max: 10
          }),
          PropertyPaneSlider('maxResults', {
            label: 'Max # of list items',
            min: 1,
            max: 1000
          })
        ]
      }
    ];

    for (let _i = 0; _i < this.properties.numCharts; _i++) {
      if (!this.properties.chartConfig?.[_i]) {
        continue;
      }
      columnPropertyOptions.push(
        {
          groupName: "Chart " + (_i + 1) + " Configuration",
          groupFields: [
            PropertyPaneTextField('chartConfig[' + _i + ']["title"]', {
              label: "Chart Title"
            }),
            PropertyPaneTextField('chartConfig[' + _i + ']["description"]', {
              label: "Description "
            }),
            PropertyPaneDropdown('chartConfig[' + _i + ']["type"]', {
              label: 'Chart Type',
              options: this._chartTypeOptions
            }),
            PropertyPaneDropdown('chartConfig[' + _i + ']["size"]', {
              label: 'Chart Size',
              options: this._chartSizeOptions
            }),
            PropertyPaneButton('chartConfig[' + _i + ']["theme"]', {
              buttonType: 0,
              text: 'Generate Theme',
              icon: 'Color',
              onClick: ((val) => {
                return new Date().valueOf();
              })
            }),
            PropertyPaneDropdown('chartConfig[' + _i + ']["url"]', {
              label: 'Chart Data Source',
              options: this.properties.siteOptions ?? []
            }),
            PropertyPaneTextField('chartConfig[' + _i + ']["dataurl"]', {
              label: 'Chart Site Url (i.e. https://contoso.sharepoint.com/path)',
              disabled: this.properties.chartConfig[_i].dataUrlDisabled
            }),
            PropertyPaneDropdown('chartConfig[' + _i + ']["list"]', {
              label: 'List Data Source',
              options: this.properties.chartConfig[_i].lists ?? [],
              disabled: this.properties.chartConfig[_i].listsDisabled
            }),
            PropertyPaneDropdown('chartConfig[' + _i + ']["col1"]', {
              label: 'Label Column',
              options: this.properties.chartConfig[_i].columns ?? [],
              disabled: this.properties.chartConfig[_i].colsDisabled
            }),
            PropertyPaneDropdown('chartConfig[' + _i + ']["col2"]', {
              label: 'Data Column',
              options: this.properties.chartConfig[_i].columns ?? [],
              disabled: this.properties.chartConfig[_i].colsDisabled
            }),
            PropertyPaneDropdown('chartConfig[' + _i + ']["unique"]', {
              label: 'Unique Identifier',
              options: this.properties.chartConfig[_i].columns ?? [],
              disabled: this.properties.chartConfig[_i].colsDisabled
            }),
            PropertyPaneDropdown('chartConfig[' + _i + ']["act"]', {
              label: 'Operation',
              options: this._chartColActions,
              disabled: this.properties.chartConfig[_i].colsDisabled
            })
          ]
        });
    }

    return {
      pages: [
        {
          header: {
            description: strings.PropertyPaneDescription
          },
          groups: columnPropertyOptions
        }
      ]
    };
  }

  protected onPropertyPaneConfigurationComplete(): void {
    this.render();
  }

  private _getSiteRootWeb(): Promise<ISPSite> {

    return this.context.spHttpClient.get(this.context.pageContext.web.absoluteUrl + `/_api/Site/RootWeb?$select=Title,Url`, SPHttpClient.configurations.v1)
      .then((response: SPHttpClientResponse) => {
        if (!response.ok) {
          throw new Error(`Request failed: ${response.status} ${response.statusText}`);
        }
        return response.json();
      });
  }

  private _getSites(rootWebUrl: string): Promise<ISPSites> {
    return this.context.spHttpClient.get(rootWebUrl + `/_api/web/webs?$select=Title,Url`, SPHttpClient.configurations.v1)
      .then((response: SPHttpClientResponse) => {
        if (!response.ok) {
          throw new Error(`Request failed: ${response.status} ${response.statusText}`);
        }
        return response.json();
      });
  }

  private _getListTitles(site: string): Promise<ISPLists> {
    return this.context.spHttpClient.get(site + `/_api/web/lists?$filter=Hidden eq false and BaseType eq 0`, SPHttpClient.configurations.v1)
      .then((response: SPHttpClientResponse) => {
        if (!response.ok) {
          throw new Error(`Request failed: ${response.status} ${response.statusText}`);
        }
        return response.json();
      });
  }

  private _getListColumns(listName: string | undefined, listsite: string): Promise<ISPFields> {
    const encodedListName = encodeURIComponent((listName ?? '').replace(/'/g, "''"));
    return this.context.spHttpClient.get(listsite + `/_api/web/lists/GetByTitle('${encodedListName}')/Fields?$filter=Hidden eq false and ReadOnlyField eq false and TypeAsString ne 'User' and TypeAsString ne 'Lookup'`, SPHttpClient.configurations.v1)
      .then((response: SPHttpClientResponse) => {
        if (!response.ok) {
          throw new Error(`Request failed: ${response.status} ${response.statusText}`);
        }
        return response.json();
      });
  }

  public getData(chartConfig: ChartConfiguration): Promise<ISPListItems> {
    const urlparttax = '&$select=*,TaxCatchAll/Term,TaxCatchAll/ID&$expand=TaxCatchAll';
    const encodedListName = encodeURIComponent((chartConfig.list ?? '').replace(/'/g, "''"));
    const resturl = `/_api/web/lists/GetByTitle(\'${encodedListName}\')/items?$orderby=Id desc&$limit=10&$top=${this.properties.maxResults}`;
    let requesturl = chartConfig.dataurl + resturl;

    if (!!chartConfig.hasTaxField) {
      requesturl = requesturl + urlparttax;
    }
    return this.context.spHttpClient.get(requesturl, SPHttpClient.configurations.v1)
      .then((response: SPHttpClientResponse) => {
        if (!response.ok) {
          throw new Error(`Request failed: ${response.status} ${response.statusText}`);
        }
        return response.json();
      });
  }

  private _updateListTitles(siteUrl: string, _chartConfig: ChartConfiguration): void {
    this._getListTitles(siteUrl).then((response) => {
      const respLists: IPropertyPaneDropdownOption[] = [];
      for (const item of response.value ?? []) {
        respLists.push({ key: item.Title, text: item.Title });
      }
      this._dropdownOptions = respLists;
      _chartConfig.lists = respLists;
      this.context.propertyPane.refresh();
    }).catch(() => {
      this.context.statusRenderer.clearLoadingIndicator(this.domElement);
      this.context.statusRenderer.renderError(this.domElement, "There was an error loading your list, please verify the selected list has Calendar Events or choose a new list.");
    });
  }

  private _updateListColumns(siteUrl: string, listName: string, _chartConfig: ChartConfiguration): void {
    this._getListColumns(listName, siteUrl).then((response) => {
      const respLists: IFieldProperty[] = [];
      for (const item of response.value ?? []) {
        respLists.push({
          key: item.InternalName,
          text: item.Title,
          fieldtype: item.TypeAsString
        });
      }
      this._columnOptions = respLists;
      _chartConfig.columns = respLists;
      this.context.propertyPane.refresh();
    }).catch(() => {
      this.context.statusRenderer.clearLoadingIndicator(this.domElement);
      this.context.statusRenderer.renderError(this.domElement, "There was an error loading your list, please verify the selected list has Calendar Events or choose a new list.");
    });
  }

}
