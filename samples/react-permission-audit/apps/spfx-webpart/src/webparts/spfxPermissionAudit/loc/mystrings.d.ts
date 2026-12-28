declare interface ISpfxPermissionAuditWebPartStrings {
  PropertyPaneDescription: string;
  ScanGroupName: string;
  IncludeSiteCatalogsLabel: string;
  ScanFunctionAppsLabel: string;
  AdditionalDefaultsLabel: string;
  AdditionalDefaultsDescription: string;
  Ui: {
    Yes: string;
    No: string;
  };
}

declare module "SpfxPermissionAuditWebPartStrings" {
  const strings: ISpfxPermissionAuditWebPartStrings;
  export = strings;
}
