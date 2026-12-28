# Bookmarks

## Summary

**Bookmarks** is a personal-links web part. Each person **adds, edits, reorders and removes their own bookmarks** directly on the page - no page edit, no admin, and no separate app - and everyone on the same web part sees **only their own** links.

Links are stored **per user in a SharePoint list** on the current site (created automatically on first use), secured with **item-level security** so one person's bookmarks are never visible to another. The web part uses only SharePoint REST - **no Microsoft Graph scopes, so it needs no extra tenant consent**.

![The Bookmarks web part in grid layout with a star marker](assets/screenshot.png)

### Layouts

| Layout | Shows |
| --- | --- |
| **List** | One link per row, with the marker, the link, and move/edit controls on hover |
| **Grid** | Cards in a configurable number of columns (2-6) |
| **Compact** | Rounded chips that wrap - good for a dense set of links in a narrow space |

![The Bookmarks web part in list layout with a heart marker](assets/bookmarks-list.png)

![The Bookmarks web part in compact chip layout](assets/bookmarks-compact.png)

### Features

- **Add / edit / remove** your own links inline - the marker (star or heart) doubles as the one-click remove toggle, and a pencil opens the edit form.
- **Reorder** with up / down controls; the order is saved per user.
- **Marker choice** - a gold **star** or a red **heart**, set in the property pane.
- **Show more / less** - a "Bookmarks to show" count keeps long lists tidy; the rest expand on demand.
- **Safe URLs** - typed addresses are sanitised (http/https, mailto, site-relative and anchor links allowed; bare domains get `https://` added; unsafe schemes such as `javascript:` are rejected).
- **Theme-aware** with an optional title, border and background, and full-bleed section support.

### How per-user isolation works

Isolation is enforced two ways, so it holds even if a site admin later changes the list settings:

1. On first use the web part creates the list and sets its **item-level security** to *read and edit items created by the user* (`ReadSecurity = 2`, `WriteSecurity = 2`). SharePoint enforces this, not just the query.
2. Every read also filters on `AuthorId eq <current user>`, so it still scopes correctly if item-level security is ever loosened.

No Microsoft Graph is used - only `SPHttpClient` against the site's own list - so the solution needs **no admin consent**.

## Compatibility

| :warning: Important |
|:---------------------------|
| Every SPFx version is optimally compatible with specific versions of Node.js. In order to be able to build this sample, make sure to use the version specified below or refer to the [SharePoint Framework compatibility page](https://aka.ms/spfx-matrix). |

This sample is built with **SharePoint Framework 1.21.1**, **React 17**, and **Node.js 22**. It runs in **SharePoint Online**.

## Applies to

- [SharePoint Framework](https://aka.ms/spfx)
- [Microsoft 365 tenant](https://developer.microsoft.com/microsoft-365/dev-program)

> Get your own free development tenant by subscribing to [Microsoft 365 developer program](https://aka.ms/o365devprogram).

## Prerequisites

- A SharePoint Online site collection with an **app catalog** (tenant or site-collection scoped)
- Users need **Contribute** rights on the site, so the web part can create the per-user list on first use and each person can save their own bookmarks

## Contributors

- [Vijay Kumar G](https://github.com/gvijaikumar9)

## Version history

| Version | Date | Comments |
| ------- | ---- | -------- |
| 1.0 | December 15, 2026 | Initial release - add / edit / reorder / remove personal bookmarks; per-user SharePoint-list storage with item-level security; list / grid / compact layouts; star or heart marker; Show more / less |

## Minimal Path to Awesome

- Clone this repository (or [download the sample](https://pnp.github.io/download-partial/?url=https://github.com/pnp/sp-dev-fx-webparts/tree/main/samples/react-bookmarks))
- Ensure that you are at the solution folder
- In the command line run:
  - `npm install`
  - `gulp bundle --ship`
  - `gulp package-solution --ship`
- Upload `sharepoint/solution/react-bookmarks.sppkg` to your **app catalog** and deploy
- On a modern page, **edit the page and add the "Bookmarks" web part** from the toolbox (group **Bookmarks**)
- Click **+** to add your first bookmark. The per-user list is created automatically on first save.

## Features

This web part illustrates the following concepts:

- Storing **per-user data in a SharePoint list** and enforcing isolation with **item-level security** (`ReadSecurity` / `WriteSecurity`) plus an `AuthorId` filter - using only `SPHttpClient`, with **no Microsoft Graph consent**
- Creating a list and its fields (a Hyperlink/URL field and a Number sort field) on demand, idempotently, from the web part
- A full **inline CRUD** experience (add / edit / reorder / remove) with optimistic updates and rollback on failure
- Guarding against stale async with a load sequence token, and against overlapping reorder writes
- **Sanitising user-entered URLs** (allowing safe schemes, adding `https://` to bare domains, rejecting `javascript:` and similar)
- Driving the property pane with layout, marker, column-count and "show count" options, and theme-aware, full-bleed-capable rendering

## Help

We do not support samples, but this community is always willing to help, and we want to improve these samples. We use GitHub to track issues, which makes it easy for community members to volunteer their time and help resolve issues.

## Disclaimer

**THIS CODE IS PROVIDED _AS IS_ WITHOUT WARRANTY OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING ANY IMPLIED WARRANTIES OF FITNESS FOR A PARTICULAR PURPOSE, MERCHANTABILITY, OR NON-INFRINGEMENT.**

<img src="https://m365-visitor-stats.azurewebsites.net/sp-dev-fx-webparts/samples/react-bookmarks" />
