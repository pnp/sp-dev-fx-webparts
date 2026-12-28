declare interface IMySharedContentWebPartStrings {
  PropertyPaneDescription: string;
  AppearanceGroupName: string;
  DataGroupName: string;
  TitleFieldLabel: string;
  ShowTitleLabel: string;
  ScopeFieldLabel: string;
  IncludeSharePointLabel: string;
  ExternalOnlyLabel: string;
  ShowInsightLabel: string;
  MaxItemsLabel: string;
  FieldHint: string;
  TenantToolGroupName: string;
  ShowTenantToolLabel: string;
  TenantToolLabelLabel: string;
  TenantToolUrlLabel: string;
}

declare module 'MySharedContentWebPartStrings' {
  const strings: IMySharedContentWebPartStrings;
  export = strings;
}
