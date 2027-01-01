import { Log } from '@microsoft/sp-core-library';
import { WebPartContext } from '@microsoft/sp-webpart-base';
import { spfi, SPFI, SPFx } from '@pnp/sp';
import '@pnp/sp/webs';
import '@pnp/sp/lists/web';
import '@pnp/sp/items/list';

import { IReadinessService } from './IReadinessService';
import {
  ISiteReadiness, ITenantReadiness, ISignalResult, SignalKey, SignalStatus
} from '../models/IReadiness';

const LOG_SOURCE = 'CopilotReadiness:TenantReadinessService';

/** Title of the list the collector (collector/Update-CopilotReadiness.ps1) writes to. */
const LIST_TITLE = 'Copilot Readiness';

/** The six signal keys, in catalogue order (matches SIGNAL_DEFS / the collector). */
const SIGNAL_KEYS: SignalKey[] = ['everyone', 'anon', 'unlabeled', 'guests', 'inherit', 'stale'];

/** One row shape as read from the governance list. */
interface IGovRow {
  Title: string;
  SiteUrl: string;
  Score: number;
  Band: string;
  ScannedAt: string;
  SignalsJson: string;
}

/**
 * TENANT readiness read from the governance list that the nightly collector writes
 * (one scored row per site). This is NOT a live per-site crawl — it is a single
 * paged list read, so it is fast and permission-trimmed by SharePoint itself
 * (only people who can read the governance site see the rollup).
 *
 * `governanceListUrl` may be either the governance SITE URL or the list's own URL;
 * both are reduced to the web URL, and the list is read by its fixed title
 * ("Copilot Readiness", the collector's default).
 *
 * Each row carries a `SignalsJson` blob of `{value,status}` per signal. The web part
 * recomputes the aggregate score from those statuses using the property-pane weights,
 * so the stored `Score` column is only a convenience sort key, not the source of truth.
 * Item-level evidence is not stored; drill-down shows the cached summary and points
 * users back to the site (where they can see live detail, access permitting).
 */
export class TenantReadinessService implements IReadinessService {

  public constructor(
    private readonly _context: WebPartContext,
    private readonly _governanceListUrl: string
  ) { /* _sp is built lazily in getTenantReadiness, after the URL guard. */ }

  public getSiteReadiness(): Promise<ISiteReadiness> {
    return Promise.reject(new Error('Switch Scope to "This site" for live single-site readiness (SiteReadinessService).'));
  }

  public async getTenantReadiness(): Promise<ITenantReadiness> {
    if (!this._governanceListUrl || !this._governanceListUrl.trim()) {
      return Promise.reject(new Error('Set the "Governance list URL" in the property pane to read the tenant rollup.'));
    }

    const webUrl = this._toWebUrl(this._governanceListUrl);
    const sp: SPFI = spfi(webUrl).using(SPFx(this._context));

    let rows: IGovRow[];
    try {
      // One read, up to the list-view threshold (5000). A per-site governance list
      // is well under that for almost every tenant; mega-tenant paging is a follow-up.
      rows = await sp.web.lists.getByTitle(LIST_TITLE).items
        .select('Title', 'SiteUrl', 'Score', 'Band', 'ScannedAt', 'SignalsJson')
        .top(5000)() as IGovRow[];
    } catch (e) {
      Log.error(LOG_SOURCE, e instanceof Error ? e : new Error(`governance list read failed: ${String(e)}`), this._context.serviceScope);
      return Promise.reject(new Error(
        `Couldn't read the "${LIST_TITLE}" list at ${webUrl}. Check the URL and that the collector has run at least once.`
      ));
    }

    const sites: ISiteReadiness[] = rows.map((r) => this._toSite(r));
    const collectorRan = this._latestScan(rows);

    return {
      tenantUrl: this._tenantHost(),
      collectorRan: collectorRan ? `last run \u00B7 ${this._fmt(collectorRan)}` : 'collector has not run yet',
      sites
    };
  }

  /** Map one governance row to an ISiteReadiness, parsing the signals blob. */
  private _toSite(r: IGovRow): ISiteReadiness {
    const scanned = this._parseDate(r.ScannedAt);
    return {
      name: r.Title || r.SiteUrl || 'Site',
      url: (r.SiteUrl || '').replace(/^https?:\/\//, ''),
      scanned: scanned ? `cached \u00B7 ${this._fmt(scanned)}` : 'cached',
      signals: this._parseSignals(r.SignalsJson)
    };
  }

  /**
   * Parse the stored signals JSON into a full, normalised signal set. Any missing or
   * malformed signal becomes a `pending` result so the site still renders and simply
   * contributes nothing to the score.
   */
  private _parseSignals(json: string): Record<SignalKey, ISignalResult> {
    let raw: Partial<Record<SignalKey, Partial<ISignalResult>>> = {};
    try {
      if (json) { raw = JSON.parse(json) as Partial<Record<SignalKey, Partial<ISignalResult>>>; }
    } catch { /* leave raw empty -> everything pending */ }

    const out = {} as Record<SignalKey, ISignalResult>;
    SIGNAL_KEYS.forEach((key) => {
      const s = raw[key];
      if (s && !s.pending && typeof s.value === 'number' && this._isStatus(s.status)) {
        out[key] = { key, value: s.value, status: s.status as SignalStatus };
      } else {
        const note = key === 'anon'
          ? 'Not collected in tenant scope \u2014 switch to This site to scan links live.'
          : 'Not available in the collected data.';
        out[key] = { key, value: 0, status: 'ok', pending: true, note };
      }
    });
    return out;
  }

  private _isStatus(v: unknown): v is SignalStatus {
    return v === 'ok' || v === 'review' || v === 'risk';
  }

  /** The most recent ScannedAt across all rows (when the collector last ran). */
  private _latestScan(rows: IGovRow[]): Date | undefined {
    let latest: Date | undefined;
    rows.forEach((r) => {
      const d = this._parseDate(r.ScannedAt);
      if (d && (!latest || d > latest)) { latest = d; }
    });
    return latest;
  }

  private _parseDate(v: string): Date | undefined {
    if (!v) { return undefined; }
    const d = new Date(v);
    return isNaN(d.getTime()) ? undefined : d;
  }

  private _fmt(d: Date): string {
    return d.toLocaleString(undefined, {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  }

  private _tenantHost(): string {
    try { return new URL(this._context.pageContext.web.absoluteUrl).host; }
    catch { return this._context.pageContext.web.absoluteUrl; }
  }

  /** Reduce a site URL or a list URL to the web URL that hosts the list. */
  private _toWebUrl(input: string): string {
    let u = (input || '').trim();
    const lower = u.toLowerCase();
    const markers = ['/lists/', '/sitepages/', '/_layouts/', '/forms/'];
    for (let i = 0; i < markers.length; i++) {
      const idx = lower.indexOf(markers[i]);
      if (idx >= 0) { u = u.substring(0, idx); break; }
    }
    return u.replace(/\/+$/, '');
  }
}
