# Copilot Readiness (CopilotGovernance)

## Summary

**Copilot Readiness** is the admin and site-owner tier of the **CopilotGovernance** toolkit. It gives a single **readiness score** for a SharePoint site, or the whole tenant, built from six governance signals, so you can see what **Microsoft 365 Copilot** would over-surface *before* you turn it on.

It has two scopes, with two different data paths, chosen from the property pane:

- **This site** (default): reads the current site **live**, client-side, with PnPjs and Microsoft Graph. One site is fast at any tenant size, and a site owner can run it on their own site with no admin rights.
- **Tenant**: reads a **governance list** that a scheduled PowerShell collector writes (one scored row per site). The web part does one paged, permission-trimmed read, so a tenant-wide scan never runs on page load.

> The rule is simple: the web part *reads*, the collector *computes*. Tenant-wide scanning never happens when the page loads.

The score comes from six signals, each resolved to `ok`, `review`, or `risk`:

- **Everyone / EEEU**: grants to "Everyone" or "Everyone except external users" in the site's role assignments and group membership.
- **Anonymous links**: "Anyone with the link" shares that need no sign-in.
- **Unlabeled documents**: files with no sensitivity label applied.
- **Guest users**: external accounts carrying the `#ext#` claim.
- **Broken inheritance**: lists and libraries with unique permissions.
- **Stale documents**: files not touched in over a year.

Score is `100 - sum(weight x factor)` where `risk = 1`, `review = 0.5`, `ok = 0`. The weights and the verdict thresholds (Ready / Needs attention / At risk) are controlled from the property pane. The included PowerShell collector mirrors the same scoring model, so Site-scope and Tenant-scope scores match for the same site.

This is the site and tenant companion to **My Shared Content**, which is the per-user, self-service tier of the same toolkit.

The sample also ships the nightly collector under `collector/` (`Update-CopilotReadiness.ps1`), which enumerates sites, computes the six signals server-side, scores each one, and upserts a row into the governance list. The web part never writes the list; the collector creates it and its columns automatically on first run.

![Copilot Readiness web part, This site scope](./assets/screenshot.png)

## Used SharePoint Framework Version

![version](https://img.shields.io/badge/version-1.18.2-green.svg)

## Applies to

- [SharePoint Framework](https://aka.ms/spfx)
- [Microsoft 365 tenant](https://docs.microsoft.com/en-us/sharepoint/dev/spfx/set-up-your-development-environment)

> Get your own free development tenant by subscribing to [Microsoft 365 developer program](http://aka.ms/o365devprogram)

## Prerequisites

The **This site** scope's anonymous-links card reads sharing links through Microsoft Graph, so an administrator approves the delegated Microsoft Graph permission below once, in **SharePoint admin center** > **Advanced** > **API access**:

- `Sites.Read.All`

The other five site signals use SharePoint REST under the signed-in user's context and need no approval. **Tenant** scope only reads a list under the user's context, so it needs nothing approved.

For **Tenant** scope, schedule the collector under `collector/` to run (an Entra app registration with `Sites.Read.All` for unattended certificate auth, or an interactive admin sign-in for testing). See `collector/README.md`.

## Contributors

- [Vijay Kumar Gilakattula](https://github.com/gvijaikumar9)

## Version history

| Version | Date         | Comments        |
| ------- | ------------ | --------------- |
| 1.0     | January 2027 | Initial release |

## Minimal Path to Awesome

- Clone this repository
- Ensure that you are at the solution folder
- in the command-line run:
  - **npm install**
  - **gulp serve**

Add the web part to a page. In the property pane, pick a **Scope**. **This site** works immediately once an admin has approved `Sites.Read.All`. **Tenant** scope needs the collector to have run at least once, and the **Governance list URL** set to the site that holds the list.

## Features

This web part illustrates the following concepts:

- A single governance readiness score for a site or a whole tenant, from six weighted signals
- Reading a site's sharing, guests, and broken inheritance live with PnPjs
- Reading anonymous sharing links with the delegated Microsoft Graph client (`MSGraphClientV3`), batched per item through `/$batch`
- Search-index aggregation for unlabeled and stale documents (`InformationProtectionLabelId`, `LastModifiedTime`)
- The read-vs-compute pattern: a nightly PowerShell collector writes a governance list, the web part reads it
- Property-pane controlled signal weights and verdict thresholds
- Theme-aware styling that works in light and dark sections
- A shared scoring model (unit-tested) reused by both the web part and the PowerShell collector

## References

- [Getting started with SharePoint Framework](https://docs.microsoft.com/en-us/sharepoint/dev/spfx/set-up-your-development-environment)
- [Use the MSGraphClientV3 to connect to Microsoft Graph](https://docs.microsoft.com/en-us/sharepoint/dev/spfx/use-msgraph)
- [PnPjs](https://pnp.github.io/pnpjs/)
- [driveItem: list permissions (Microsoft Graph)](https://learn.microsoft.com/en-us/graph/api/driveitem-list-permissions)
- [Prepare your organization's data for Microsoft 365 Copilot](https://learn.microsoft.com/en-us/microsoft-365-copilot/microsoft-365-copilot-setup)


<img src="https://m365-visitor-stats.azurewebsites.net/sp-dev-fx-webparts/samples/react-copilot-readiness" />
