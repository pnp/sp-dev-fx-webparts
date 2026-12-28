# SPFx Permission Audit

## Summary

Read-only SharePoint web part for administrators that lists every delegated API permission granted to the **SharePoint Online Web Client Extensibility** enterprise application (`08e18876-6177-487e-b8b5-cf950c1e598c`) — the principal SPFx uses for API access. It shows which SPFx packages request each permission, whether it is granted or pending, and which Azure Function Apps accept those APIs.

The sample is a monorepo-style solution: the web part (`apps/spfx-webpart`) depends on three local TypeScript packages (`packages/audit-core`, `packages/audit-services`, `packages/audit-ui`) that are copied into `node_modules` at install time, so the sibling folders must be built before the web part.

Full documentation lives in the web part's own [README](apps/spfx-webpart/README.md): features, classification rules, data flow, permission trade-offs, and the property pane.

![SPFx applications tab](assets/screenshot-applications.png)
![Permissions tab](assets/screenshot-audit.png)

## Compatibility

| :warning: Important                                                                                                                                                                                                                                                                                       |
| :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every SPFx version is optimally compatible with specific versions of Node.js. In order to be able to Toolchain this sample, you need to ensure that the version of Node on your workstation matches one of the versions listed in this section. This sample will not work on a different version of Node. |
| Refer to <https://aka.ms/spfx-matrix> for more information on SPFx compatibility.                                                                                                                                                                                                                         |

This sample is optimally compatible with the following environment configuration:

![SPFx 1.24.2](https://img.shields.io/badge/SPFx-1.24.2-green.svg)
![Node.js v22.14+ / v24](https://img.shields.io/badge/Node.js-v22.14%2B%20%2F%20v24-green.svg)
![Toolchain: Heft](https://img.shields.io/badge/Toolchain-Heft-green.svg)
![Compatible with SharePoint Online](https://img.shields.io/badge/SharePoint%20Online-Compatible-green.svg)
![Does not work with SharePoint 2019](https://img.shields.io/badge/SharePoint%20Server%202019-Incompatible-red.svg "SharePoint Server 2019 requires SPFx 1.4.1 or lower")
![Does not work with SharePoint 2016 (Feature Pack 2)](<https://img.shields.io/badge/SharePoint%20Server%202016%20(Feature%20Pack%202)-Incompatible-red.svg> "SharePoint Server 2016 Feature Pack 2 requires SPFx 1.1")
![Local Workbench Unsupported](https://img.shields.io/badge/Local%20Workbench-Unsupported-red.svg "Local workbench is no longer available as of SPFx 1.13 and above")
![Hosted Workbench Compatible](https://img.shields.io/badge/Hosted%20Workbench-Compatible-green.svg)

## Applies to

- [SharePoint Framework](https://aka.ms/spfx)
- [Microsoft 365 tenant](https://docs.microsoft.com/sharepoint/dev/spfx/set-up-your-developer-tenant)

> Get your own free development tenant by subscribing to [Microsoft 365 developer program](http://aka.ms/o365devprogram)

## Solution

| Solution               | Author(s)                                     |
| ---------------------- | --------------------------------------------- |
| react-permission-audit | [João Mendes](https://github.com/joaojmendes) |

## Version history

| Version | Date              | Comments                        |
| ------- | ----------------- | ------------------------------- |
| 1.0.0   | December 10, 2026 | Initial release as a PnP sample |

## Disclaimer

**THIS CODE IS PROVIDED _AS IS_ WITHOUT WARRANTY OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING ANY IMPLIED WARRANTIES OF FITNESS FOR A PARTICULAR PURPOSE, MERCHANTABILITY, OR NON-INFRINGEMENT.**

---

## Minimal Path to Awesome

The web part depends on the three sibling packages in `packages/`, so build them **first** (in order), then install and run the web part:

- Clone this repository
- Build the local packages, in order (each folder must be installed and built before the next):
  - `npm install && npm run build` in `packages/audit-core`
  - `npm install && npm run build` in `packages/audit-services`
  - `npm install && npm run build` in `packages/audit-ui`

- Then at the solution folder (`apps/spfx-webpart`), in the command-line run:
  - `npm install`
  - `heft start` or `heft test --clean --production && heft package-solution --production`

> The `file:` dependencies are copied into the web part's `node_modules` at install time (via `.npmrc` with `install-links=true`), so a package's `lib/` output must exist **before** installing the web part.

## Features

- **Permissions** tab: one row per granted _API + permission_, with scope, classification, risk, requesting SPFx apps, and consent type
- **Drawer** with the SPFx applications that request each permission (version, deployed state, catalog, App Catalog link) and a link to the enterprise app's permissions in the Entra admin center
- **SPFx applications** tab: every `.sppkg` in the tenant and optionally site collection App Catalogs, with requested vs. granted permissions
- **Azure Function Apps** tab (optional): Function Apps and deployment slots matched to SPFx-granted APIs, with blocking/review checks on client allow-list, CORS, and authentication
- Clickable summary cards, debounced quick search, filters drawer, sortable resizable columns, CSV export, light/dark theme, responsive layout
- Built with SPFx 1.24.2, React 18, TypeScript, Fluent UI v9, Emotion, and Jotai

## Prerequisites

- The signed-in user must hold an **active** Global Administrator, SharePoint Administrator, or Global Reader role (PIM eligible roles must be activated).
- The solution requests **Microsoft Graph `Directory.Read.All`** and **Azure Resource Manager `user_impersonation`**. Both must be approved in SharePoint admin center → Advanced → API access by a Global Administrator.
- Azure Function App scanning reads ARM with the user's own Azure permissions (Reader on the subscriptions is enough).

> ⚠️ SPFx API permissions are granted to the shared SPFx principal and become available to every SPFx solution in the tenant. See the [trade-off discussion](apps/spfx-webpart/README.md#access-and-permissions) before approving.

## Known limitations

- The web part reads live APIs only (Graph, SPHttpClient, AadHttpClient); there is no mock mode.
- The Azure Function App check can't see token validation or CORS implemented in code, Easy Auth configured from a file, or subscriptions the user can't read.
- The Microsoft default-permission list is a curated heuristic (Microsoft publishes no official list); extend it in the property pane.

## References

- [Getting started with SharePoint Framework](https://docs.microsoft.com/sharepoint/dev/spfx/set-up-your-developer-tenant)
- [Use Microsoft Graph in your solution](https://docs.microsoft.com/sharepoint/dev/spfx/web-parts/get-started/using-microsoft-graph-apis)
- [Resource Graph REST API](https://learn.microsoft.com/en-us/rest/api/azureresourcegraph/resourcegraph/resources/resources)
- [Web App authentication settings](https://learn.microsoft.com/en-us/rest/api/appservice/web-apps/get-auth-settings-v-2-without-secrets)
- [Microsoft 365 Patterns and Practices](https://aka.ms/m365pnp)
- [Heft Documentation](https://heft.rushstack.io/)

## Contributors

- [João Mendes](https://github.com/joaojmendes)

<img src="https://m365-visitor-stats.azurewebsites.net/sp-dev-fx-webparts/samples/react-permission-audit" />
