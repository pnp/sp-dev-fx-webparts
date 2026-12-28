define([], function () {
  return {
    PropertyPaneDescription:
      "Read-only audit of the delegated permissions granted to the SharePoint Online Web Client Extensibility enterprise application and the Azure Function Apps that accept them.",
    ScanGroupName: "Scan settings",
    IncludeSiteCatalogsLabel: "Include site collection App Catalogs",
    ScanFunctionAppsLabel: "Scan Azure Function Apps",
    AdditionalDefaultsLabel: "Additional Microsoft default permissions",
    AdditionalDefaultsDescription:
      "One per line as 'Resource, Permission'. These are classified as Microsoft defaults in addition to the built-in list.",
    Ui: {
      Yes: "Yes",
      No: "No",
    },
  };
});
