# Copilot Readiness: tenant collector

`Update-CopilotReadiness.ps1` is the nightly companion to the **Copilot Readiness**
SPFx web part. It computes, server-side, the same six governance signals the web
part's **Site** scope computes live, scores every site, and writes one row per site
into a governance SharePoint list. The web part's **Tenant** scope then *reads* that
list instead of scanning the tenant on page load.

> **The web part reads, the collector computes.**

## Why a collector

Scanning a whole tenant on page load would be slow and would hammer Search and the
SharePoint APIs every time someone opened the page. Instead:

- **Site** scope → the web part reads the *current* site live (one site, fast at any
  tenant size).
- **Tenant** scope → the web part reads this pre-computed list (one paged query).
  The list is **permission-trimmed**, so only people with access to the governance
  site/list see the rollup.

## What it collects

| Signal | Source | Status thresholds |
|---|---|---|
| `everyone` | "Everyone" (`c:0(.s\|true`) / EEEU (`spo-grid-all-users`) in web role assignments **and** site-group members | any true-Everyone → risk · any EEEU → review |
| `unlabeled` | Search: documents with an empty `InformationProtectionLabelId` | ≥50% risk · ≥20% review |
| `stale` | Search: documents with `LastModifiedTime` older than `-StaleMonths` (default 12) | ≥40% risk · ≥15% review |
| `guests` | Site users carrying the `#ext#` external claim | ≥15 risk · ≥1 review |
| `inherit` | Lists/libraries with broken permission inheritance (`HasUniqueRoleAssignments`) | ≥10 risk · ≥1 review |
| `anon` | **Not collected**, written as `pending` | excluded from the score |

**Anonymous "Anyone with the link" shares are intentionally not collected here.**
Enumerating them tenant-wide means a per-item permission walk across every library,
which is prohibitive for a nightly job. The web part's *Site* scope collects it live
via Microsoft Graph when `Sites.Read.All` is consented; in *Tenant* scope it shows
as pending, exactly as Site scope does when that Graph permission is absent.

The thresholds and the scoring model (weights `everyone 20 · anon 18 · unlabeled 18
· guests 10 · inherit 10 · stale 8`; `score = 100 − Σ(weight × factor)`;
`risk = 1 · review = 0.5 · ok = 0`; pending signals excluded) **mirror
`services/scoring.ts`**. Keep the two in step if you change one.

## The governance list

Created automatically on first run (`-ListTitle`, default **"Copilot Readiness"**):

| Column | Type | Purpose |
|---|---|---|
| `Title` | Text | Site display name |
| `SiteUrl` | Text | Upsert key (one row per site) |
| `Score` | Number | Score with default weights (sort/CI convenience) |
| `Band` | Text | `ok` / `review` / `risk` |
| `ScannedAt` | DateTime | When this site was scanned |
| `SignalsJson` | Note | The full `signals` object (`{value,status}` per signal) |

The web part recomputes the aggregate from `SignalsJson` using the **property-pane
weights**, so changing weights in the web part re-scores the tenant view without
re-running the collector. `Score` is just a convenient pre-computed sort key.

Evidence items (the actual files/links behind a count) are **not** stored. The list
stays small and no item URLs leak into it. In Tenant scope the drill-down points the
user back to the site to see live detail.

## Running it

Requires **PnP.PowerShell** and an Entra app registration (`-ClientId`) with
`Sites.FullControl.All` (or at least read across the sites you scan, plus write to
the governance list).

```powershell
# Interactive single-site test
.\Update-CopilotReadiness.ps1 `
  -AdminUrl https://contoso-admin.sharepoint.com `
  -GovernanceSiteUrl https://contoso.sharepoint.com/sites/Governance `
  -ClientId 00000000-0000-0000-0000-000000000000 `
  -SiteUrl https://contoso.sharepoint.com/sites/Marketing -Interactive

# Staged: first 25 Group sites, write a CSV too
.\Update-CopilotReadiness.ps1 `
  -AdminUrl https://contoso-admin.sharepoint.com `
  -GovernanceSiteUrl https://contoso.sharepoint.com/sites/Governance `
  -ClientId 00000000-0000-0000-0000-000000000000 `
  -TemplateFilter "GROUP#0" -MaxSites 25 -CsvPath .\readiness.csv -Interactive

# Unattended nightly run (app-only certificate)
.\Update-CopilotReadiness.ps1 `
  -AdminUrl https://contoso-admin.sharepoint.com `
  -GovernanceSiteUrl https://contoso.sharepoint.com/sites/Governance `
  -ClientId 00000000-0000-0000-0000-000000000000 `
  -Tenant contoso.onmicrosoft.com -Thumbprint AABBCCDD11223344...
```

Schedule the unattended form with Windows Task Scheduler or Azure Automation
(off-hours; a full-tenant pass is the heavy run).

## Notes & caveats

- **Read-only against content.** The only thing written is the governance list.
- **Search reflects the index, not real time**. Newly added/migrated documents lag
  until crawled, so `unlabeled`/`stale` percentages trail recent changes.
- **Throttling**: `Invoke-WithRetry` honours `Retry-After` on 429/503 for the Search
  and list calls; run the full tenant pass off-hours.
- **`inherit` is container-level** (lists/libraries), matching the web part; an
  item-level inheritance scan is a deeper, costlier pass left for later.
- Re-run is idempotent: existing rows are updated in place, keyed by `SiteUrl`.
