declare interface IBookmarksWebPartStrings {
  PropertyPaneDescription: string;
  AppearanceGroupName: string;
  DataGroupName: string;
  TitleFieldLabel: string;
  LayoutFieldLabel: string;
  ColumnsFieldLabel: string;
  ShowCountFieldLabel: string;
  MarkerFieldLabel: string;
  ListFieldLabel: string;
  FieldHint: string;
}

declare module 'BookmarksWebPartStrings' {
  const strings: IBookmarksWebPartStrings;
  export = strings;
}
