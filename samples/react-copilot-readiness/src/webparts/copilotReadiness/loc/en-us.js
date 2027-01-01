define([], function () {
  return {
    "PropertyPaneDescription": "Configure how Copilot Readiness is scored and sourced.",

    "ScopeGroupName": "Scope & data source",
    "ScopeFieldLabel": "Scope",
    "ScopeSite": "This site (live)",
    "ScopeTenant": "Tenant (governance list)",
    "GovListLabel": "Governance list URL",
    "GovListDescription": "Tenant scope only. The list the nightly collector writes one scored row per site to.",

    "WeightsGroupName": "Signal weights",
    "WeightsNote": "How much each failing signal subtracts from 100. A signal at 'Review' counts for half its weight.",
    "SigEveryone": "Shared with Everyone / EEEU",
    "SigAnon": "Anonymous links",
    "SigUnlabeled": "Unlabeled documents",
    "SigGuests": "Guest / external users",
    "SigInherit": "Broken permission inheritance",
    "SigStale": "Stale documents",

    "ThresholdsGroupName": "Verdict thresholds",
    "ReadyAt": "Score for 'Ready for Copilot'",
    "AttentionAt": "Score for 'Needs attention'"
  }
});
