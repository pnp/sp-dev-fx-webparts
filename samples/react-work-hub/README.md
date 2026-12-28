# Work Hub

## Summary

Work Hub is a personal "my day" app that reads three SharePoint lists (timesheet, support requests and invoices) with [PnPjs](https://pnp.github.io/pnpjs/) and shows them as one branded page: hours logged per project, the latest support requests, the latest invoice outcomes and an ordered list of what needs your attention.

In read mode it can cover the whole browser window with its own side menu and header, so a Single Part App Page looks like a standalone app while still using SharePoint's data, navigation, search and permissions.

![Work Hub on a Single Part App Page, 1920x1080](assets/work-hub.png)

## Compatibility

| :warning: Important          |
|:---------------------------|
| Every SPFx version is optimally compatible with specific versions of Node.js. In order to be able to build this sample, you need to ensure that the version of Node on your workstation matches one of the versions listed in this section. This sample will not work on a different version of Node.|
|Refer to <https://aka.ms/spfx-matrix> for more information on SPFx compatibility.   |

This sample is optimally compatible with the following environment configuration:

![SPFx 1.24.0](https://img.shields.io/badge/SPFx-1.24.0-green.svg)
![Node.js v22 | v24](https://img.shields.io/badge/Node.js-v22%20%7C%20v24-green.svg)
![Toolchain: Heft](https://img.shields.io/badge/Toolchain-Heft-green.svg)
![Compatible with SharePoint Online](https://img.shields.io/badge/SharePoint%20Online-Compatible-green.svg)
![Does not work with SharePoint 2019](https://img.shields.io/badge/SharePoint%20Server%202019-Incompatible-red.svg "SharePoint Server 2019 requires SPFx 1.4.1 or lower")
![Does not work with SharePoint 2016 (Feature Pack 2)](https://img.shields.io/badge/SharePoint%20Server%202016%20(Feature%20Pack%202)-Incompatible-red.svg "SharePoint Server 2016 Feature Pack 2 requires SPFx 1.1")
![Local Workbench Unsupported](https://img.shields.io/badge/Local%20Workbench-Unsupported-red.svg "Local workbench is no longer available as of SPFx 1.13 and above")
![Teams No: Not designed for Microsoft Teams](https://img.shields.io/badge/Teams-No-red.svg "Not designed for Microsoft Teams")

## Applies to

* [SharePoint Framework](https://learn.microsoft.com/sharepoint/dev/spfx/sharepoint-framework-overview)
* [PnPjs](https://pnp.github.io/pnpjs/)
* [Microsoft 365 tenant](https://learn.microsoft.com/sharepoint/dev/spfx/set-up-your-development-environment)

> Get your own free development tenant by subscribing to [Microsoft 365 developer program](https://aka.ms/m365/devprogram)

## Contributors

* [Adrián Calleja Polanco](https://github.com/adrii0113)

## Version history

|Version|Date|Comments|
|-------|----|--------|
|1.0|December 10, 2026|Initial release|

## Prerequisites

The web part reads three lists on the current site (or on the site set in the web part properties). By default their titles are **Timesheet**, **Support requests** and **Invoices**, and it uses these columns (internal names):

| List | Columns |
|------|---------|
| Timesheet | `WorkDate` (Date), `ProjectName` (Text), `Hours` (Number), `EntrySource` (Text) |
| Support requests | `RequestCategory` (Choice), `RequestStatus` (Choice: New, Auto-resolved, Assigned, Closed), `SupportOwner` (Text), `DueBy` (Date), `SolutionUsed` (Text) |
| Invoices | `InvoiceAmount` (Number), `InvoiceCurrency` (Choice), `AmountEUR` (Number), `VatCheck` (Text), `InvoiceStatus` (Choice: New, Pending approval, Approved, Rejected, Rejected - invalid VAT, Duplicate, VAT check unavailable, Error) |

The sample includes a script that creates the three lists with these columns and sample items:

1. Install [CLI for Microsoft 365](https://pnp.github.io/cli-microsoft365/) and sign in: `npm install -g @pnp/cli-microsoft365`, then `m365 login`.
2. From the sample folder, run `node scripts/provision-lists.mjs https://contoso.sharepoint.com/sites/your-site`.

The script stops without changing anything if a list with one of those titles already exists on the site. Sample dates are relative to the day you run it, so the hero card shows the hours "logged today".

Users need read access to the three lists. No API permissions are required.

## Minimal path to awesome

* Clone this repository (or [download this solution as a .ZIP file](https://pnp.github.io/download-partial/?url=https://github.com/pnp/sp-dev-fx-webparts/tree/main/samples/react-work-hub) then unzip it)
* From your command line, change your current directory to the directory containing this sample (`react-work-hub`, located under `samples`)
* Create the sample lists on a test site (see **Prerequisites**)
* in the command line run:
  * `npm install`
  * `npm run build`
* Upload `sharepoint/solution/react-work-hub.sppkg` to your tenant or site collection app catalog, deploy it and add the app to the site
* Add the **Work Hub** web part to a modern page on that site. For the full-page app experience, put it on a page with the **Single Part App Page** layout, which you can create with `m365 spo page add --webUrl <siteUrl> --name WorkHub.aspx --title "Work Hub" --layoutType SingleWebPartAppPage`
* On a regular page with other content, turn off **Cover the whole window in read mode** in the web part properties

> For development, `npm run start` serves the web part for the hosted workbench (`https://contoso.sharepoint.com/sites/your-site/_layouts/workbench.aspx`).

## Features

This web part illustrates the following concepts on top of the SharePoint Framework:

* **PnPjs v4 with SPFx**: one `spfi(siteUrl).using(SPFx(this.context))` instance per data source, selective imports (`@pnp/sp/webs`, `lists`, `items`, `navigation`, `profiles`) and `select` to read only the needed columns.
* **Paging with the PnPjs async iterator**: `for await (const page of items)` reads every item, page by page, without assuming the list has fewer than 5,000 items. The sample adds `es2018.asynciterable` to the `lib` setting in `tsconfig.json` so this compiles with the SPFx TypeScript target.
* **Per-list error handling**: the three lists are read in parallel, and when one fails the error card names that list and shows SharePoint's message (for example a 404 for a wrong list title), taken from the PnPjs `HttpRequestError`.
* **Full-screen app shell** (optional): in read mode the web part's own root element is `position: fixed` over the whole window, with a side menu built from the site's Quick Launch, links to the lists' default views, SharePoint search and the user's profile photo. It does not restyle or hide any SharePoint element. In edit mode, when the **Cover the whole window in read mode** property is off, or when the URL has `?sharepoint=1` (the **Edit in SharePoint** menu item), SharePoint's own UI is shown as usual.
* **Loading, empty and error states**, with every visible string in the `loc` folder.
* **Pure, tested logic**: the totals and the "what needs me" ordering live in `utils/summarise.ts` and are covered by Jest tests that run with `npm run build`.
* A fixed brand style in SCSS variables (`WorkHub.module.scss`), and a single-column layout below 1000 px.

### Web part properties

| Property | Description | Default |
|----------|-------------|---------|
| Site URL | Site that holds the three lists. Empty uses the current site. | (empty) |
| Timesheet list title | Title of the timesheet list | `Timesheet` |
| Support requests list title | Title of the support requests list | `Support requests` |
| Invoices list title | Title of the invoices list | `Invoices` |
| Cover the whole window in read mode | Shows Work Hub as a full-screen app over SharePoint's chrome | On |

## Help

We do not support samples, but this community is always willing to help, and we want to improve these samples. We use GitHub to track issues, which makes it easy for  community members to volunteer their time and help resolve issues.

If you're having issues building the solution, please run [spfx doctor](https://pnp.github.io/cli-microsoft365/cmd/spfx/spfx-doctor/) from within the solution folder to diagnose incompatibility issues with your environment.

You can try looking at [issues related to this sample](https://github.com/pnp/sp-dev-fx-webparts/issues?q=label%3A%22sample%3A%20react-work-hub%22) to see if anybody else is having the same issues.

You can also try looking at [discussions related to this sample](https://github.com/pnp/sp-dev-fx-webparts/discussions?discussions_q=react-work-hub) and see what the community is saying.

If you encounter any issues using this sample, [create a new issue](https://github.com/pnp/sp-dev-fx-webparts/issues/new?assignees=&labels=Needs%3A+Triage+%3Amag%3A%2Ctype%3Abug-suspected%2Csample%3A%20react-work-hub&template=bug-report.yml&sample=react-work-hub&authors=@adrii0113&title=react-work-hub%20-%20).

For questions regarding this sample, [create a new question](https://github.com/pnp/sp-dev-fx-webparts/issues/new?assignees=&labels=Needs%3A+Triage+%3Amag%3A%2Ctype%3Aquestion%2Csample%3A%20react-work-hub&template=question.yml&sample=react-work-hub&authors=@adrii0113&title=react-work-hub%20-%20).

Finally, if you have an idea for improvement, [make a suggestion](https://github.com/pnp/sp-dev-fx-webparts/issues/new?assignees=&labels=Needs%3A+Triage+%3Amag%3A%2Ctype%3Aenhancement%2Csample%3A%20react-work-hub&template=suggestion.yml&sample=react-work-hub&authors=@adrii0113&title=react-work-hub%20-%20).

## Disclaimer

**THIS CODE IS PROVIDED *AS IS* WITHOUT WARRANTY OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING ANY IMPLIED WARRANTIES OF FITNESS FOR A PARTICULAR PURPOSE, MERCHANTABILITY, OR NON-INFRINGEMENT.**

<img src="https://m365-visitor-stats.azurewebsites.net/sp-dev-fx-webparts/samples/react-work-hub" />
