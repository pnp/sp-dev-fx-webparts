# My Shared Content (CopilotGovernance)

## Summary

**My Shared Content** is the end-user, self-service tier of the **CopilotGovernance** toolkit. It shows the signed-in user which items are shared too broadly across *their own* OneDrive **and the SharePoint sites they work in** (the host site plus sites they follow), resolved into plain language, and lets them tighten each one in a single click, **before Microsoft 365 Copilot starts surfacing that content**.

Every other oversharing tool is admin or tenant-facing. This one is personal: it runs **as the signed-in user**, so it needs no tenant admin rights, and any employee can drop it on their page and clean up their own exposure.

What it shows:

- A headline number, "you have shared N items broadly", with a breakdown (anyone-with-the-link, company-wide, external).
- A list of the broadly shared items, grouped by location (**OneDrive** and **SharePoint**), each with a plain-language **"who can reach this"** line that resolves the confusing parts (Everyone, Everyone except external users, company-wide links, anyone links, external guests).
- A one-tap **Stop sharing** action on each audience, which removes that permission through Microsoft Graph.
- A one-line, deterministic insight ("most of your exposure is anyone-with-the-link, tighten those first").
- A configurable footer link to a **tenant-wide scan tool** (defaults to [User Access Explorer](https://github.com/gvijaikumar9/UserAccessExplorer)) for admins who need to scan every user, not just themselves. The link text, URL, and visibility are all set in the property pane.

It reads the signed-in user's own sharing live through Microsoft Graph, so everyone sees their own exposure and can tighten it in place.

> This is the end-user companion to the **CopilotGovernance** PowerShell module, which produces the admin, tenant-wide Copilot readiness report.

> **Note on tightening:** for an OneDrive *anyone-with-the-link* share, **Stop sharing** cleanly removes that link. A grant that is **inherited from the site** is surfaced (it is genuinely Copilot-reachable) but shown as *"Managed at the site level"* with no Stop sharing button, because removing an inherited permission per item fails or breaks inheritance - that tenant/site remediation is the job of the admin CopilotGovernance tooling.

> **Scan scope and bounds:** the live read is deliberately bounded so it stays fast and never runs away - per drive it walks up to 120 items across up to 30 folders, and it scans the host site plus up to 4 sites you follow. It is a fast self-service check, not an exhaustive tenant crawl; the admin, tenant-wide scan is the companion tool linked in the footer. Microsoft Graph throttling (HTTP 429/503) is handled by the built-in retry middleware of `MSGraphClientV3`.

## Used SharePoint Framework Version

![version](https://img.shields.io/badge/version-1.21.1-green.svg)

## Applies to

- [SharePoint Framework](https://aka.ms/spfx)
- [Microsoft 365 tenant](https://docs.microsoft.com/en-us/sharepoint/dev/spfx/set-up-your-development-environment)

> Get your own free development tenant by subscribing to [Microsoft 365 developer program](http://aka.ms/o365devprogram)

## Prerequisites

The web part reads live sharing through Microsoft Graph, so an administrator must approve the delegated Microsoft Graph permissions below once, in **SharePoint admin center > Advanced > API access**:

- `Files.Read.All`
- `Sites.Read.All`
- `Files.ReadWrite.All` (only needed for the one-tap "Stop sharing" action)

## Contributors

- [Vijay Kumar Gilakattula](https://github.com/gvijaikumar9)

## Version history

| Version | Date             | Comments        |
| ------- | ---------------- | --------------- |
| 1.0     | December 2026    | Initial release |

## Minimal Path to Awesome

- Clone this repository
- Ensure that you are at the solution folder
- in the command-line run:
  - **npm install**
  - **gulp serve**

Add the web part to a page (an admin must have approved the Graph permissions above). It reads the signed-in user's own broadly shared items and lists them for review.

## Features

This web part illustrates the following concepts:

- Reading a user's own OneDrive sharing with the delegated Microsoft Graph client (`MSGraphClientV3`)
- Resolving raw driveItem permissions (links and direct grants) into plain-language audiences
- Classifying oversharing by risk (anyone link, company-wide, external) without any admin rights
- Remediating a share in place by deleting a Graph permission
- Theme-aware Fluent styling that works in light and dark
- A standard container property group (title, border, background) shared across the CopilotGovernance web parts

## References

- [Getting started with SharePoint Framework](https://docs.microsoft.com/en-us/sharepoint/dev/spfx/set-up-your-development-environment)
- [Use the MSGraphClientV3 to connect to Microsoft Graph](https://docs.microsoft.com/en-us/sharepoint/dev/spfx/use-msgraph)
- [driveItem: permissions (Microsoft Graph)](https://learn.microsoft.com/en-us/graph/api/driveitem-list-permissions)
- [Prepare your organization's data for Microsoft 365 Copilot](https://learn.microsoft.com/en-us/microsoft-365-copilot/microsoft-365-copilot-setup)


<img src="https://telemetry.sharepointpnp.com/sp-dev-fx-webparts/samples/react-my-shared-content" />
