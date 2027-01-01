<#
.SYNOPSIS
    Nightly tenant-wide Copilot Readiness collector for the Copilot Readiness web part.

.DESCRIPTION
    Walks every site in the tenant (or a filtered subset), computes the same six
    governance signals the web part's Site scope computes live, scores each site,
    and upserts one row per site into a governance SharePoint list. The web part's
    Tenant scope then READS that list (one paged query) instead of scanning the
    tenant on page load.

        "The web part reads, the collector computes."

    Signals collected (mirroring SiteReadinessService.ts):
      everyone  - "Everyone" (c:0(.s|true) / "Everyone except external users"
                  (spo-grid-all-users) in web role assignments or site groups
      unlabeled - documents with an empty InformationProtectionLabelId (search)
      stale     - documents whose LastModifiedTime is older than -StaleMonths (search)
      guests    - site users carrying the #ext# external claim
      inherit   - lists/libraries with broken permission inheritance
      anon      - anonymous "Anyone with the link" shares. NOT collected by this
                  script (tenant-wide per-item permission walks are prohibitive);
                  written as pending so the web part excludes it from the score,
                  exactly as Site scope does when the Graph permission is absent.

    READ-ONLY against tenant content. The ONLY thing it writes is the governance list.

.PARAMETER AdminUrl
    SharePoint admin centre URL, e.g. https://contoso-admin.sharepoint.com.
    Required to enumerate sites with Get-PnPTenantSite.

.PARAMETER GovernanceSiteUrl
    URL of the site that holds (or will hold) the governance list.

.PARAMETER ListTitle
    Governance list title. Created if missing. Default "Copilot Readiness".

.PARAMETER ClientId
    Entra (Azure AD) app registration client id used by PnP PowerShell.

.PARAMETER Interactive
    Sign in interactively (for testing / a single site). The default when no
    certificate parameters are supplied.

.PARAMETER Tenant
    Tenant id or *.onmicrosoft.com name, for app-only certificate auth (unattended).

.PARAMETER Thumbprint
    Certificate thumbprint in the local store, for app-only auth (with -Tenant).

.PARAMETER CertificatePath
    Path to a .pfx certificate, as an alternative to -Thumbprint (with -Tenant).

.PARAMETER CertificatePassword
    SecureString password for -CertificatePath.

.PARAMETER SiteUrl
    Scan only this one site (testing). Overrides tenant enumeration.

.PARAMETER MaxSites
    Cap the number of sites scanned (testing / staged rollout). 0 = no cap.

.PARAMETER TemplateFilter
    Only scan sites whose template matches this wildcard, e.g. "GROUP#0".

.PARAMETER StaleMonths
    A document older than this many months counts as stale. Default 12.

.PARAMETER CsvPath
    Optional path to also write a flat CSV of the scored sites.

.EXAMPLE
    # Unattended nightly run (scheduled task / Azure Automation), app-only cert:
    .\Update-CopilotReadiness.ps1 `
        -AdminUrl https://contoso-admin.sharepoint.com `
        -GovernanceSiteUrl https://contoso.sharepoint.com/sites/Governance `
        -ClientId 00000000-0000-0000-0000-000000000000 `
        -Tenant contoso.onmicrosoft.com -Thumbprint AABBCCDD...

.EXAMPLE
    # Interactive single-site test:
    .\Update-CopilotReadiness.ps1 `
        -AdminUrl https://contoso-admin.sharepoint.com `
        -GovernanceSiteUrl https://contoso.sharepoint.com/sites/Governance `
        -ClientId 00000000-0000-0000-0000-000000000000 `
        -SiteUrl https://contoso.sharepoint.com/sites/Marketing -Interactive

.NOTES
    Author : Vijay Kumar G
    License: MIT
    Requires: PnP.PowerShell 2.x+
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)] [string] $AdminUrl,
    [Parameter(Mandatory = $true)] [string] $GovernanceSiteUrl,
    [string] $ListTitle = 'Copilot Readiness',
    [Parameter(Mandatory = $true)] [string] $ClientId,

    [switch] $Interactive,
    [string] $Tenant,
    [string] $Thumbprint,
    [string] $CertificatePath,
    [securestring] $CertificatePassword,

    [string] $SiteUrl,
    [int]    $MaxSites = 0,
    [string] $TemplateFilter,
    [int]    $StaleMonths = 12,
    [string] $CsvPath
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

# --- Scoring model (MUST match services/scoring.ts) ---------------------------
$script:Weights = @{ everyone = 20; anon = 18; unlabeled = 18; guests = 10; inherit = 10; stale = 8 }
$script:Factor  = @{ risk = 1.0; review = 0.5; ok = 0.0 }
$script:ReadyAt = 80
$script:AttentionAt = 50

# Claim fragments for broad-access principals.
$script:ClaimEEEU     = 'spo-grid-all-users'
$script:ClaimEveryone = 'c:0(.s|true'

function Connect-Target {
    <#
        Connect PnP to a URL with whichever auth mode the caller chose. Reads the
        script-level auth parameters ($ClientId/$Tenant/$Thumbprint/...) via
        PowerShell's parent-scope lookup - correct for a single-file script.
    #>
    param([Parameter(Mandatory)][string] $Url)

    if (-not $Interactive -and $Tenant -and $Thumbprint) {
        Connect-PnPOnline -Url $Url -ClientId $ClientId -Tenant $Tenant -Thumbprint $Thumbprint
    }
    elseif (-not $Interactive -and $Tenant -and $CertificatePath) {
        Connect-PnPOnline -Url $Url -ClientId $ClientId -Tenant $Tenant `
            -CertificatePath $CertificatePath -CertificatePassword $CertificatePassword
    }
    else {
        # Default: interactive sign-in (also the explicit -Interactive path).
        Connect-PnPOnline -Url $Url -ClientId $ClientId -Interactive
    }
}

function Invoke-WithRetry {
    <# Light throttle guard: honour Retry-After on 429/503, a few attempts. #>
    param([Parameter(Mandatory)][scriptblock] $Script, [int] $MaxAttempts = 5)
    for ($attempt = 1; $attempt -le $MaxAttempts; $attempt++) {
        try { return & $Script }
        catch {
            $resp = $_.Exception.Response
            $code = $null
            if ($resp -and ($resp.PSObject.Properties.Name -contains 'StatusCode')) { $code = [int]$resp.StatusCode }
            if (($code -eq 429 -or $code -eq 503) -and $attempt -lt $MaxAttempts) {
                $wait = 5 * $attempt
                if ($resp.Headers -and $resp.Headers['Retry-After']) {
                    [int]::TryParse($resp.Headers['Retry-After'], [ref]$wait) | Out-Null
                }
                Write-Warning "Throttled ($code). Waiting $wait s (attempt $attempt/$MaxAttempts)..."
                Start-Sleep -Seconds $wait
                continue
            }
            throw
        }
    }
}

function Get-DocStatus {
    param([int] $Percent, [int] $Risk, [int] $Review)
    if ($Percent -ge $Risk) { return 'risk' }
    if ($Percent -ge $Review) { return 'review' }
    return 'ok'
}

function Get-DocumentSignals {
    <# unlabeled % and stale % from ONE paged search pass over the site's docs. #>
    param([Parameter(Mandatory)][string] $Site)

    $cutoff   = (Get-Date).AddMonths(-1 * $StaleMonths)
    $pageSize = 500
    $maxRows  = 10000
    $total = 0; $unlabeled = 0; $stale = 0
    $query = "IsDocument:1 Path:$Site*"

    for ($start = 0; $start -lt $maxRows; $start += $pageSize) {
        $res = Invoke-WithRetry { Submit-PnPSearchQuery -Query $query `
                -SelectProperties 'InformationProtectionLabelId', 'LastModifiedTime' `
                -StartRow $start -MaxResults $pageSize -TrimDuplicates:$false }
        $total = $res.TotalRows
        $rows = $res.ResultRows
        if (-not $rows -or $rows.Count -eq 0) { break }

        foreach ($row in $rows) {
            $label = $row['InformationProtectionLabelId']
            if ([string]::IsNullOrWhiteSpace($label)) { $unlabeled++ }

            $lmRaw = $row['LastModifiedTime']
            if ($lmRaw) {
                $lm = [datetime]::MinValue
                if ([datetime]::TryParse($lmRaw, [ref]$lm) -and $lm -lt $cutoff) { $stale++ }
            }
        }
        if (($start + $pageSize) -ge [Math]::Min($total, $maxRows)) { break }
    }

    $counted = [Math]::Min($total, $maxRows)
    $uPct = if ($counted -gt 0) { [int][Math]::Round(($unlabeled / $counted) * 100) } else { 0 }
    $sPct = if ($counted -gt 0) { [int][Math]::Round(($stale / $counted) * 100) } else { 0 }

    return @{
        unlabeled = @{ key = 'unlabeled'; value = $uPct; status = (Get-DocStatus $uPct 50 20) }
        stale     = @{ key = 'stale';     value = $sPct; status = (Get-DocStatus $sPct 40 15) }
    }
}

function Get-GuestSignal {
    $users = Invoke-WithRetry { Get-PnPUser }
    $guests = @($users | Where-Object { $_.LoginName -and $_.LoginName.ToLower().Contains('#ext#') })
    $n = $guests.Count
    $status = if ($n -ge 15) { 'risk' } elseif ($n -ge 1) { 'review' } else { 'ok' }
    return @{ key = 'guests'; value = $n; status = $status }
}

function Get-InheritSignal {
    $lists = Invoke-WithRetry { Get-PnPList -Includes HasUniqueRoleAssignments }
    $broken = @($lists | Where-Object { -not $_.Hidden -and $_.HasUniqueRoleAssignments })
    $n = $broken.Count
    $status = if ($n -ge 10) { 'risk' } elseif ($n -ge 1) { 'review' } else { 'ok' }
    return @{ key = 'inherit'; value = $n; status = $status }
}

function Test-BroadClaim {
    param([string] $Login)
    if ([string]::IsNullOrWhiteSpace($Login)) { return $null }
    $l = $Login.ToLower()
    if ($l.Contains($script:ClaimEEEU)) { return 'eeeu' }
    if ($l.Contains($script:ClaimEveryone)) { return 'everyone' }
    return $null
}

function Get-EveryoneSignal {
    $everyoneCount = 0; $eeeuCount = 0

    # 1. Direct web-level role assignments.
    $web = Get-PnPWeb
    $ras = Invoke-WithRetry { Get-PnPProperty -ClientObject $web -Property RoleAssignments }
    foreach ($ra in $ras) {
        $member = Get-PnPProperty -ClientObject $ra -Property Member
        switch (Test-BroadClaim $member.LoginName) {
            'everyone' { $everyoneCount++ }
            'eeeu'     { $eeeuCount++ }
        }
    }

    # 2. Members of the site's SharePoint groups (e.g. EEEU added to "Members").
    $groups = Invoke-WithRetry { Get-PnPGroup }
    foreach ($g in $groups) {
        $members = Invoke-WithRetry { Get-PnPGroupMember -Group $g }
        foreach ($m in $members) {
            switch (Test-BroadClaim $m.LoginName) {
                'everyone' { $everyoneCount++ }
                'eeeu'     { $eeeuCount++ }
            }
        }
    }

    $total = $everyoneCount + $eeeuCount
    $status = if ($everyoneCount -gt 0) { 'risk' } elseif ($eeeuCount -gt 0) { 'review' } else { 'ok' }
    return @{ key = 'everyone'; value = $total; status = $status }
}

function Get-SiteReadiness {
    <# Compute all signals for one site. Returns an ordered signals hashtable. #>
    param([Parameter(Mandatory)][string] $Site)

    $docs = Get-DocumentSignals -Site $Site

    return [ordered]@{
        everyone  = (Get-EveryoneSignal)
        # anon is NOT collected tenant-wide (see .DESCRIPTION) - marked pending.
        anon      = @{ key = 'anon'; value = 0; status = 'ok'; pending = $true }
        unlabeled = $docs.unlabeled
        guests    = (Get-GuestSignal)
        inherit   = (Get-InheritSignal)
        stale     = $docs.stale
    }
}

function Get-Score {
    <# Score = 100 - sum(weight * factor); pending signals excluded. Matches computeScore. #>
    param([Parameter(Mandatory)] $Signals)
    $penalty = 0.0
    foreach ($key in $script:Weights.Keys) {
        $sig = $Signals[$key]
        if (-not $sig -or ($sig.ContainsKey('pending') -and $sig.pending)) { continue }
        $penalty += $script:Weights[$key] * $script:Factor[$sig.status]
    }
    return [int][Math]::Max(0, [Math]::Round(100 - $penalty))
}

function Get-Band {
    param([int] $Score)
    if ($Score -ge $script:ReadyAt) { return 'ok' }
    if ($Score -ge $script:AttentionAt) { return 'review' }
    return 'risk'
}

function Confirm-GovernanceList {
    <# Create the governance list + columns if they don't exist. Idempotent. #>
    $list = Get-PnPList -Identity $ListTitle -ErrorAction SilentlyContinue
    if (-not $list) {
        Write-Host "Creating list '$ListTitle'..." -ForegroundColor Cyan
        $list = New-PnPList -Title $ListTitle -Template GenericList -OnQuickLaunch:$false
    }

    $existing = (Get-PnPField -List $ListTitle | Select-Object -ExpandProperty InternalName)
    function Add-IfMissing {
        param([string] $Internal, [string] $Display, [string] $Type)
        if ($existing -notcontains $Internal) {
            Add-PnPField -List $ListTitle -InternalName $Internal -DisplayName $Display -Type $Type | Out-Null
        }
    }
    Add-IfMissing 'SiteUrl'     'Site URL'    'Text'
    Add-IfMissing 'Score'       'Score'       'Number'
    Add-IfMissing 'Band'        'Band'        'Text'
    Add-IfMissing 'ScannedAt'   'Scanned At'  'DateTime'
    Add-IfMissing 'SignalsJson' 'Signals JSON' 'Note'

    return $list
}

function Set-ReadinessRow {
    <# Upsert one site's scored row into the governance list, keyed by SiteUrl. #>
    param(
        [Parameter(Mandatory)][string] $Site,
        [Parameter(Mandatory)][string] $Name,
        [Parameter(Mandatory)] $Signals,
        [Parameter(Mandatory)][int] $Score,
        [Parameter(Mandatory)][string] $Band,
        [Parameter(Mandatory)][datetime] $ScannedAt
    )

    $json = ($Signals | ConvertTo-Json -Depth 6 -Compress)
    $values = @{
        Title       = $Name
        SiteUrl     = $Site
        Score       = $Score
        Band        = $Band
        ScannedAt   = $ScannedAt
        SignalsJson = $json
    }

    $caml = "<View><Query><Where><Eq><FieldRef Name='SiteUrl'/><Value Type='Text'>$([System.Security.SecurityElement]::Escape($Site))</Value></Eq></Where></Query><RowLimit>1</RowLimit></View>"
    $existingItem = Invoke-WithRetry { Get-PnPListItem -List $ListTitle -Query $caml }

    if ($existingItem) {
        Invoke-WithRetry { Set-PnPListItem -List $ListTitle -Identity $existingItem.Id -Values $values | Out-Null }
    }
    else {
        Invoke-WithRetry { Add-PnPListItem -List $ListTitle -Values $values | Out-Null }
    }
}

# --- Main ---------------------------------------------------------------------
$results = New-Object System.Collections.Generic.List[object]
$started = Get-Date

try {
    # 1. Resolve the list of sites to scan.
    if ($SiteUrl) {
        $targets = @([pscustomobject]@{ Url = $SiteUrl; Title = $null })
    }
    else {
        Write-Host "Connecting to admin: $AdminUrl" -ForegroundColor Cyan
        Connect-Target -Url $AdminUrl
        $all = Invoke-WithRetry { Get-PnPTenantSite }
        if ($TemplateFilter) { $all = $all | Where-Object { $_.Template -like $TemplateFilter } }
        $targets = $all | Select-Object Url, Title
        if ($MaxSites -gt 0) { $targets = $targets | Select-Object -First $MaxSites }
    }
    Write-Host "Sites to scan: $($targets.Count)" -ForegroundColor Cyan

    # 2. Ensure the governance list exists (connect to the governance site first).
    Connect-Target -Url $GovernanceSiteUrl
    Confirm-GovernanceList | Out-Null

    # 3. Scan each site, score it, upsert the row.
    $i = 0
    foreach ($t in $targets) {
        $i++
        Write-Host "[$i/$($targets.Count)] $($t.Url)" -ForegroundColor Gray
        try {
            Connect-Target -Url $t.Url
            $web = Get-PnPWeb
            $name = if ($t.Title) { $t.Title } else { $web.Title }

            $signals   = Get-SiteReadiness -Site $t.Url
            $score     = Get-Score -Signals $signals
            $band      = Get-Band -Score $score
            $scannedAt = Get-Date

            # Write the row from the governance-site connection.
            Connect-Target -Url $GovernanceSiteUrl
            Set-ReadinessRow -Site $t.Url -Name $name -Signals $signals -Score $score -Band $band -ScannedAt $scannedAt

            $results.Add([pscustomobject]@{
                    Site = $t.Url; Name = $name; Score = $score; Band = $band
                    Everyone = $signals.everyone.status; Unlabeled = $signals.unlabeled.value
                    Stale = $signals.stale.value; Guests = $signals.guests.value; Inherit = $signals.inherit.value
                })
        }
        catch {
            Write-Warning "  Skipped $($t.Url): $($_.Exception.Message)"
        }
    }
}
finally {
    # 4. Report.
    if ($results.Count -gt 0) {
        Write-Host ""
        $results | Sort-Object Score | Format-Table -AutoSize
        if ($CsvPath) {
            $results | Sort-Object Score | Export-Csv -Path $CsvPath -NoTypeInformation -Encoding UTF8
            Write-Host "CSV written: $CsvPath" -ForegroundColor Green
        }
    }
    $elapsed = (Get-Date) - $started
    Write-Host ("Done. {0} site(s) in {1:n0}s." -f $results.Count, $elapsed.TotalSeconds) -ForegroundColor Green
}
