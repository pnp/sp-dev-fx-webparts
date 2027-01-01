declare interface ICopilotReadinessWebPartStrings {
  PropertyPaneDescription: string;

  ScopeGroupName: string;
  ScopeFieldLabel: string;
  ScopeSite: string;
  ScopeTenant: string;
  GovListLabel: string;
  GovListDescription: string;

  WeightsGroupName: string;
  WeightsNote: string;
  SigEveryone: string;
  SigAnon: string;
  SigUnlabeled: string;
  SigGuests: string;
  SigInherit: string;
  SigStale: string;

  ThresholdsGroupName: string;
  ReadyAt: string;
  AttentionAt: string;
}

declare module 'CopilotReadinessWebPartStrings' {
  const strings: ICopilotReadinessWebPartStrings;
  export = strings;
}
