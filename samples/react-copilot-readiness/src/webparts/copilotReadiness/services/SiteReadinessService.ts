import { Log } from '@microsoft/sp-core-library';
import { WebPartContext } from '@microsoft/sp-webpart-base';
import { spfi, SPFI, SPFx } from '@pnp/sp';
import '@pnp/sp/search';
import '@pnp/sp/webs';
import '@pnp/sp/site-users/web';
import '@pnp/sp/lists/web';
import '@pnp/sp/security';
import '@pnp/sp/site-groups/web';

import { IReadinessService } from './IReadinessService';
import {
  ISiteReadiness, ITenantReadiness, ISignalResult, IEvidenceItem, SignalKey, SignalStatus
} from '../models/IReadiness';

const LOG_SOURCE = 'CopilotReadiness:SiteReadinessService';

/**
 * LIVE, client-side readiness for the CURRENT site.
 *
 * Implemented so far:
 *   - unlabeled documents  -> SharePoint Search aggregation on the
 *     `InformationProtectionLabelId` managed property (empty = no sensitivity label)
 *   - stale documents       -> SharePoint Search on `LastModifiedTime` older than 12 months
 *     (computed in the SAME crawl as unlabeled, see `_documentSignals`)
 *   - guest / external users -> site users whose login name carries the #ext# claim
 *   - broken inheritance     -> lists/libraries with HasUniqueRoleAssignments
 *   - Everyone/EEEU grants   -> web role assignments + site-group members whose login
 *     is the "Everyone" (c:0(.s|true) or "Everyone except external users" (spo-grid-all-users) claim
 *   - anonymous "Anyone" links -> Microsoft Graph walk of the default document library,
 *     counting items with a sharing permission whose `link.scope === 'anonymous'`
 *
 * All six signals are implemented. The anon-links signal needs the Sites.Read.All
 * Graph permission consented on the app catalog; if it is missing (or the call
 * fails), `_anonLinks` returns a `pending` result so the rest of the score still loads.
 */
export class SiteReadinessService implements IReadinessService {

  private readonly _sp: SPFI;

  public constructor(private readonly _context: WebPartContext) {
    this._sp = spfi().using(SPFx(_context));
  }

  public async getSiteReadiness(): Promise<ISiteReadiness> {
    const web = this._context.pageContext.web;
    const sitePath = web.absoluteUrl;

    // Each collector is isolated: one failing signal degrades to a muted "couldn't
    // measure" card (logged) rather than failing the whole readiness view.
    const [docs, guests, inherit, everyone, anon] = await Promise.all([
      this._safeDocuments(sitePath),
      this._safe('guests', () => this._guests()),
      this._safe('inherit', () => this._brokenInheritance()),
      this._safe('everyone', () => this._everyoneAccess()),
      this._anonLinks(sitePath) // has its own graceful fallback
    ]);

    return {
      name: web.title,
      url: sitePath.replace(/^https?:\/\//, ''),
      scanned: 'live \u00B7 just now',
      isHome: true,
      signals: {
        everyone,
        anon,
        unlabeled: docs.unlabeled,
        guests,
        inherit,
        stale: docs.stale
      }
    };
  }

  public getTenantReadiness(): Promise<ITenantReadiness> {
    return Promise.reject(new Error('Tenant scope reads the governance list (TenantReadinessService), not this site service.'));
  }

  /** A signal that could not be measured: shown muted, excluded from the score. */
  private _pending(key: SignalKey, note?: string): ISignalResult {
    return { key, value: 0, status: 'ok', pending: true, note };
  }

  /** Run one collector; on failure log it and return a muted result instead of rejecting. */
  private async _safe(key: SignalKey, fn: () => Promise<ISignalResult>): Promise<ISignalResult> {
    try {
      return await fn();
    } catch (e) {
      Log.error(LOG_SOURCE, e instanceof Error ? e : new Error(`${key} collector failed: ${String(e)}`), this._context.serviceScope);
      return this._pending(key, 'Couldn\u2019t be measured \u2014 check access or try again.');
    }
  }

  /** Fault-isolated wrapper for the combined unlabeled+stale document crawl. */
  private async _safeDocuments(sitePath: string): Promise<{ unlabeled: ISignalResult; stale: ISignalResult }> {
    try {
      return await this._documentSignals(sitePath);
    } catch (e) {
      Log.error(LOG_SOURCE, e instanceof Error ? e : new Error(`document crawl failed: ${String(e)}`), this._context.serviceScope);
      const note = 'Couldn\u2019t be measured \u2014 search may be unavailable.';
      return { unlabeled: this._pending('unlabeled', note), stale: this._pending('stale', note) };
    }
  }

  /**
   * Two document signals from ONE search pass over the site's documents:
   *   - unlabeled: docs whose `InformationProtectionLabelId` is empty
   *   - stale:     docs whose `LastModifiedTime` is older than the cutoff (12 months)
   * Folding both into a single paged crawl halves the search load versus two
   * separate passes. Reflects the search INDEX (newly added/migrated docs lag
   * until crawled).
   */
  private async _documentSignals(sitePath: string): Promise<{ unlabeled: ISignalResult; stale: ISignalResult }> {
    const pageSize = 500;
    const maxRows = 10000; // search ceiling guard
    let total = 0;
    let unlabeled = 0;
    let stale = 0;
    const unlabeledEv: IEvidenceItem[] = [];
    const staleEv: IEvidenceItem[] = [];

    const cutoff = new Date();
    cutoff.setFullYear(cutoff.getFullYear() - 1);

    for (let start = 0; start < maxRows; start += pageSize) {
      const res = await this._sp.search({
        Querytext: `IsDocument:1 Path:${sitePath}/*`,
        SelectProperties: ['Title', 'Path', 'InformationProtectionLabelId', 'LastModifiedTime'],
        RowLimit: pageSize,
        StartRow: start,
        TrimDuplicates: false
      });

      if (!res) { break; }
      total = res.TotalRows || 0;
      const rows = (res.PrimarySearchResults || []) as unknown as Array<Record<string, string>>;
      if (rows.length === 0) { break; }

      rows.forEach((r) => {
        const label = r.InformationProtectionLabelId;
        if (!label || `${label}`.trim() === '') {
          unlabeled++;
          if (unlabeledEv.length < 10) {
            unlabeledEv.push({
              title: r.Title || r.Path || 'Untitled document',
              url: r.Path || '#',
              detail: 'No sensitivity label'
            });
          }
        }

        const lm = r.LastModifiedTime ? new Date(r.LastModifiedTime) : undefined;
        if (lm && !isNaN(lm.getTime()) && lm < cutoff) {
          stale++;
          if (staleEv.length < 10) {
            staleEv.push({
              title: r.Title || r.Path || 'Untitled document',
              url: r.Path || '#',
              detail: `Last modified ${lm.toISOString().slice(0, 10)}`
            });
          }
        }
      });

      if (start + pageSize >= Math.min(total, maxRows)) { break; }
    }

    const counted = Math.min(total, maxRows);
    const uPct = counted > 0 ? Math.round((unlabeled / counted) * 100) : 0;
    const sPct = counted > 0 ? Math.round((stale / counted) * 100) : 0;
    const uStatus: SignalStatus = uPct >= 50 ? 'risk' : uPct >= 20 ? 'review' : 'ok';
    const sStatus: SignalStatus = sPct >= 40 ? 'risk' : sPct >= 15 ? 'review' : 'ok';

    return {
      unlabeled: { key: 'unlabeled', value: uPct, status: uStatus, items: unlabeledEv },
      stale: { key: 'stale', value: sPct, status: sStatus, items: staleEv }
    };
  }

  /**
   * Guest / external users with access to this site. External users carry the
   * `#ext#` claim in their login name (e.g. user_contoso.com#ext#@tenant.onmicrosoft.com).
   */
  private async _guests(): Promise<ISignalResult> {
    const users = await this._sp.web.siteUsers();
    const guests = (users || []).filter((u) => ((u.LoginName || '').toLowerCase().indexOf('#ext#') >= 0));

    const evidence: IEvidenceItem[] = guests.slice(0, 10).map((g) => ({
      title: g.Title || g.Email || 'Guest user',
      url: '#',
      detail: g.Email || g.LoginName || 'External user'
    }));

    const count = guests.length;
    const status: SignalStatus = count >= 15 ? 'risk' : count >= 1 ? 'review' : 'ok';
    return { key: 'guests', value: count, status, items: evidence };
  }

  /**
   * Broken permission inheritance: lists/libraries on this site with unique
   * role assignments. (Container-level; an item-level scan is a deeper, costlier
   * pass left for later.)
   */
  private async _brokenInheritance(): Promise<ISignalResult> {
    // HasUniqueRoleAssignments is a valid OData field but not in PnPjs's IListInfo type.
    const lists = await this._sp.web.lists
      .select('Title', 'HasUniqueRoleAssignments', 'Hidden', 'DefaultViewUrl')
      .filter('Hidden eq false')() as unknown as Array<{
        Title: string; HasUniqueRoleAssignments: boolean; DefaultViewUrl: string;
      }>;

    const broken = (lists || []).filter((l) => l.HasUniqueRoleAssignments === true);

    const evidence: IEvidenceItem[] = broken.slice(0, 10).map((l) => ({
      title: l.Title || 'List',
      url: l.DefaultViewUrl || '#',
      detail: 'Unique permissions \u2014 inheritance broken'
    }));

    const count = broken.length;
    const status: SignalStatus = count >= 10 ? 'risk' : count >= 1 ? 'review' : 'ok';
    return { key: 'inherit', value: count, status, items: evidence };
  }

  /**
   * "Everyone" / "Everyone except external users" (EEEU) grants on this site.
   * These are the broadest oversharing signal for Copilot: anything they can reach
   * is retrievable org-wide. Claims:
   *   - Everyone                      -> login is `c:0(.s|true`
   *   - Everyone except external users -> login contains `spo-grid-all-users`
   * Checked in two places a grant can hide: direct web-level role assignments, and
   * membership of the site's SharePoint groups. True "Everyone" (which includes
   * external/anonymous) is always risk; EEEU alone is review.
   */
  private async _everyoneAccess(): Promise<ISignalResult> {
    const classify = (login: string | undefined): 'Everyone' | 'Everyone except external users' | undefined => {
      const l = (login || '').toLowerCase();
      if (!l) { return undefined; }
      if (l.indexOf('spo-grid-all-users') >= 0) { return 'Everyone except external users'; }
      if (l.indexOf('c:0(.s|true') >= 0) { return 'Everyone'; }
      return undefined;
    };

    const hits: IEvidenceItem[] = [];
    let everyoneCount = 0;
    let eeeuCount = 0;
    const tally = (kind: 'Everyone' | 'Everyone except external users', detail: string): void => {
      if (kind === 'Everyone') { everyoneCount++; } else { eeeuCount++; }
      if (hits.length < 10) { hits.push({ title: kind, url: '#', detail }); }
    };

    // 1. Direct web-level role assignments.
    const ras = await this._sp.web.roleAssignments
      .expand('Member', 'RoleDefinitionBindings')
      .select('Member/LoginName', 'Member/Title', 'RoleDefinitionBindings/Name')() as unknown as Array<{
        Member: { LoginName: string; Title: string };
        RoleDefinitionBindings: Array<{ Name: string }>;
      }>;

    (ras || []).forEach((ra) => {
      const kind = classify(ra.Member && ra.Member.LoginName);
      if (kind) {
        const roles = (ra.RoleDefinitionBindings || []).map((r) => r.Name).join(', ');
        tally(kind, `Granted directly \u2014 ${roles || 'site access'}`);
      }
    });

    // 2. Members of the site's SharePoint groups (e.g. EEEU added to "Members").
    const groups = await this._sp.web.siteGroups
      .expand('Users')
      .select('Title', 'Users/LoginName', 'Users/Title')() as unknown as Array<{
        Title: string;
        Users: Array<{ LoginName: string; Title: string }>;
      }>;

    (groups || []).forEach((g) => {
      (g.Users || []).forEach((u) => {
        const kind = classify(u.LoginName);
        if (kind) { tally(kind, `Member of \u201C${g.Title}\u201D`); }
      });
    });

    const total = everyoneCount + eeeuCount;
    const status: SignalStatus = everyoneCount > 0 ? 'risk' : eeeuCount > 0 ? 'review' : 'ok';
    return { key: 'everyone', value: total, status, items: hits };
  }

  /**
   * Anonymous "Anyone with the link" shares in the site's default document library,
   * via Microsoft Graph, in two bounded phases:
   *   1. Walk folders breadth-first and collect FILE ids (no permission data — Graph
   *      does NOT support `$expand=permissions` on a children listing: it returns
   *      "Operation not supported").
   *   2. Fetch each file's `/permissions` in `$batch` requests (20 per call) and count
   *      those with a sharing link whose `link.scope === 'anonymous'`.
   * Bounded by file/request ceilings so it stays affordable on a page load (v1 = the
   * default drive only). Honest about limits: a found anonymous link is always
   * reported, but a clean "0" on a library too large to fully scan returns `pending`
   * (indeterminate) rather than a falsely reassuring "ok".
   * Any failure (permission, transient) logs and degrades to `pending`.
   */
  private async _anonLinks(sitePath: string): Promise<ISignalResult> {
    try {
      const graph = await this._context.msGraphClientFactory.getClient('3');

      const u = new URL(sitePath);
      const site: IGraphIdOnly = await graph.api(`/sites/${u.hostname}:${u.pathname}`).select('id').get();
      const drive: IGraphIdOnly = await graph.api(`/sites/${site.id}/drive`).select('id').get();
      const driveId = drive.id;

      // --- Phase 1: collect file ids via a bounded folder walk ---
      const maxFiles = 400;     // files whose permissions we'll check
      const maxListReq = 40;    // folder-page request ceiling
      const files: Array<{ id: string; name: string; webUrl: string }> = [];
      let listReq = 0;
      let truncated = false;
      const folderQueue: string[] = ['root'];

      while (folderQueue.length > 0 && files.length < maxFiles && listReq < maxListReq) {
        const folderId = folderQueue.shift() as string;
        let next: string | undefined =
          `/drives/${driveId}/items/${folderId}/children?$top=200&$select=id,name,webUrl,folder,file`;

        while (next && files.length < maxFiles && listReq < maxListReq) {
          listReq++;
          const page: IGraphChildrenPage = await graph.api(next).get();
          (page.value || []).forEach((it) => {
            if (it.folder) {
              folderQueue.push(it.id);
            } else if (files.length < maxFiles) {
              files.push({ id: it.id, name: it.name || 'Item', webUrl: it.webUrl || '#' });
            } else {
              truncated = true;
            }
          });
          next = page['@odata.nextLink'];
        }
      }
      if (folderQueue.length > 0 || listReq >= maxListReq) { truncated = true; }

      // --- Phase 2: batch the per-item permission lookups (20 per $batch) ---
      let anon = 0;
      const evidence: IEvidenceItem[] = [];
      for (let i = 0; i < files.length; i += 20) {
        const chunk = files.slice(i, i + 20);
        const requests = chunk.map((f, idx) => ({
          id: String(idx),
          method: 'GET',
          url: `/drives/${driveId}/items/${f.id}/permissions?$select=link`
        }));
        const resp: IGraphBatchResponse = await graph.api('/$batch').post({ requests });
        (resp.responses || []).forEach((r) => {
          const f = chunk[parseInt(r.id, 10)];
          const perms = (r.body && r.body.value) || [];
          const isAnon = perms.some((p) => !!(p.link && p.link.scope === 'anonymous'));
          if (isAnon && f) {
            anon++;
            if (evidence.length < 10) {
              evidence.push({ title: f.name, url: f.webUrl, detail: 'Anyone-with-the-link (anonymous) share' });
            }
          }
        });
      }

      // Honest reporting: a clean zero on a truncated library is indeterminate.
      if (anon === 0 && truncated) {
        return this._pending('anon', 'Library too large to scan live \u2014 no anonymous links found in the first ' + files.length + ' files.');
      }
      const status: SignalStatus = anon >= 5 ? 'risk' : anon >= 1 ? 'review' : 'ok';
      const note = truncated ? `At least this many; scanned the first ${files.length} files.` : undefined;
      return { key: 'anon', value: anon, status, items: evidence, note };
    } catch (e) {
      Log.error(LOG_SOURCE, e instanceof Error ? e : new Error(`anon-links collector failed: ${String(e)}`), this._context.serviceScope);
      return this._pending('anon', 'Couldn\u2019t read sharing links from Microsoft Graph.');
    }
  }
}

interface IGraphIdOnly { id: string; }

interface IGraphPermission { link?: { scope?: string }; }

interface IGraphDriveItem {
  id: string;
  name?: string;
  webUrl?: string;
  folder?: unknown;
  file?: unknown;
}

interface IGraphChildrenPage {
  value: IGraphDriveItem[];
  '@odata.nextLink'?: string;
}

interface IGraphBatchResponse {
  responses: Array<{
    id: string;
    status: number;
    body?: { value?: IGraphPermission[] };
  }>;
}
