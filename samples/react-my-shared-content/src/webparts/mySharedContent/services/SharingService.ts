import { ISharedItem, IAudience, RiskLevel, SourceKind } from '../models/ISharedItem';

// Minimal structural shape of the Microsoft Graph client we use. Typing against this
// instead of MSGraphClientV3 avoids the dual-declaration conflict that happens when
// two builds of @microsoft/sp-http-msgraph end up in the dependency tree.
interface IGraphResult {
  value?: unknown[];
  id?: string;
  displayName?: string;
  name?: string;
}
interface IGraphRequest {
  version(v: string): IGraphRequest;
  select(s: string): IGraphRequest;
  top(n: number): IGraphRequest;
  get(): Promise<IGraphResult>;
  delete(): Promise<unknown>;
}
export interface IGraphClient {
  api(path: string): IGraphRequest;
}

// Raw Graph shapes we read (only the fields we use).
interface IGraphIdentity {
  user?: { displayName?: string; email?: string; id?: string };
  siteUser?: { displayName?: string; loginName?: string; email?: string };
  group?: { displayName?: string };
}
interface IGraphPermission {
  id: string;
  roles?: string[];
  link?: { scope?: string; type?: string; webUrl?: string };
  grantedToV2?: IGraphIdentity;
  grantedToIdentitiesV2?: IGraphIdentity[];
  inheritedFrom?: unknown; // present when the permission is inherited from a parent / the site
}
interface IGraphDriveItem {
  id: string;
  name?: string;
  webUrl?: string;
  folder?: { childCount?: number };
  file?: unknown;
  shared?: unknown; // the "shared" facet is present when an item is shared
}
interface IGraphFollowedSite {
  id?: string;
  displayName?: string;
  name?: string;
}

const RISK_ORDER: Record<RiskLevel, number> = { low: 0, medium: 1, high: 2 };
const SCAN_CAP = 120;   // most drive items to look at per drive, keeps the live read fast
const FOLDER_CAP = 30;  // most folders to walk per drive
const SITE_CAP = 4;     // most SharePoint sites to scan (host site + followed sites)

/**
 * Reads the signed-in user's own sharing through Microsoft Graph - across their OneDrive
 * and the SharePoint sites they work in (the host site plus sites they follow) - and
 * resolves it into plain-language "who can reach this" audiences. Part of the
 * CopilotGovernance toolkit (end-user, self-service tier). Runs as the user, so it needs
 * only delegated Files.Read.All / Sites.Read.All to read and Files.ReadWrite.All to tighten.
 */
export class SharingService {
  private _getClient: () => Promise<IGraphClient>;
  private _myDomain: string;
  private _hostWebUrl: string;

  constructor(getClient: () => Promise<IGraphClient>, myEmail: string, hostWebUrl: string) {
    this._getClient = getClient;
    this._myDomain = (myEmail.split('@')[1] || '').toLowerCase();
    this._hostWebUrl = hostWebUrl || '';
  }

  /** Find the user's items that are shared beyond themselves, in OneDrive and SharePoint. */
  public async getSharedItems(scope: string, externalOnly: boolean, max: number, includeSharePoint: boolean): Promise<ISharedItem[]> {
    const client = await this._getClient();
    const all: ISharedItem[] = [];

    // OneDrive. A failure here (no access / consent / no OneDrive) is surfaced so the UI
    // shows the real reason instead of a false "nothing shared".
    const myDriveId = await this._resolveDriveId(client, '/me/drive', true);
    if (myDriveId) {
      const odLocation = scope === 'onedriveShared' ? 'Files I shared' : 'OneDrive';
      all.push(...await this._scanDrive(client, myDriveId, 'onedrive', odLocation, externalOnly));
    }

    // SharePoint sites the user works in. Best-effort: a site we cannot read is skipped.
    if (includeSharePoint) {
      const sites = await this._sitesToScan(client);
      for (const site of sites) {
        const driveId = await this._resolveDriveId(client, `/sites/${site.id}/drive`, false);
        if (!driveId) { continue; }
        all.push(...await this._scanDrive(client, driveId, 'sharepoint', site.name, externalOnly));
      }
    }

    all.sort((a, b) => RISK_ORDER[b.risk] - RISK_ORDER[a.risk]);
    return all.slice(0, max);
  }

  /** Resolve a drive endpoint ('/me/drive' or '/sites/{id}/drive') to its drive id. */
  private async _resolveDriveId(client: IGraphClient, drivePath: string, rethrow: boolean): Promise<string | undefined> {
    try {
      const res = await client.api(drivePath).version('v1.0').select('id').get();
      return res && res.id ? res.id : undefined;
    } catch (e) {
      if (rethrow) { throw e; }
      return undefined;
    }
  }

  /** The SharePoint sites to scan: the host site, then sites the user follows (bounded). */
  private async _sitesToScan(client: IGraphClient): Promise<{ id: string; name: string }[]> {
    const out: { id: string; name: string }[] = [];
    const seen: Record<string, boolean> = {};

    // Host site (the site the web part is placed on).
    const hostPath = this._graphSitePath(this._hostWebUrl);
    if (hostPath) {
      try {
        const site = await client.api(`/sites/${hostPath}`).version('v1.0').select('id,displayName,name').get();
        if (site && site.id) { out.push({ id: site.id, name: site.displayName || site.name || 'This site' }); seen[site.id] = true; }
      } catch { /* host site not reachable - skip */ }
    }

    // Followed sites.
    try {
      const res = await client.api('/me/followedSites').version('v1.0').get();
      const sites = (res && res.value ? res.value : []) as IGraphFollowedSite[];
      for (const s of sites) {
        if (out.length >= SITE_CAP) { break; }
        if (s.id && !seen[s.id]) { out.push({ id: s.id, name: s.displayName || s.name || 'Site' }); seen[s.id] = true; }
      }
    } catch { /* followed sites not available - just use the host site */ }

    return out.slice(0, SITE_CAP);
  }

  /** Turn a web URL (https://host/sites/x) into a Graph site path (host:/sites/x). */
  private _graphSitePath(url: string): string {
    const bare = (url || '').replace(/^https?:\/\//i, '').replace(/\/$/, '');
    if (!bare) { return ''; }
    const slash = bare.indexOf('/');
    if (slash < 0) { return bare; } // root site: just the hostname
    return `${bare.substring(0, slash)}:${bare.substring(slash)}`;
  }

  /** Breadth-first walk of one drive, bounded so a live read never runs away. */
  private async _scanDrive(client: IGraphClient, driveId: string, source: SourceKind, location: string, externalOnly: boolean): Promise<ISharedItem[]> {
    const items: ISharedItem[] = [];
    const folderQueue: string[] = ['root'];
    let scanned = 0;
    let foldersWalked = 0;

    while (folderQueue.length > 0 && scanned < SCAN_CAP && foldersWalked < FOLDER_CAP) {
      const folderId = folderQueue.shift() as string;
      foldersWalked++;
      let children: IGraphDriveItem[] = [];
      try {
        const res = await client
          .api(`/drives/${driveId}/items/${folderId}/children`)
          .version('v1.0')
          .select('id,name,webUrl,folder,file,shared')
          .top(200)
          .get();
        children = (res && res.value ? res.value : []) as IGraphDriveItem[];
      } catch {
        continue; // a folder we cannot read is skipped silently
      }

      for (const child of children) {
        if (scanned >= SCAN_CAP) { break; }
        scanned++;
        if (child.folder) { folderQueue.push(child.id); }

        // The `shared` facet is a fast hint, but it can lag or be absent for items shared
        // only through an anonymous / organization link (no direct grant to set it). So for
        // files we always read permissions; for folders we trust the facet to keep the
        // number of Graph calls bounded. Unshared files cost one empty read and are dropped.
        if (child.folder && !child.shared) { continue; }

        const audiences = await this._audiencesFor(client, driveId, child.id, externalOnly);
        if (audiences.length === 0) { continue; }

        const risk = audiences.reduce<RiskLevel>((worst, a) => RISK_ORDER[a.risk] > RISK_ORDER[worst] ? a.risk : worst, 'low');
        items.push({
          id: child.id,
          driveId: driveId,
          name: child.name || '(untitled)',
          webUrl: child.webUrl || '#',
          kind: child.folder ? 'folder' : 'file',
          source: source,
          location: location,
          audiences: audiences,
          risk: risk
        });
      }
    }

    return items;
  }

  /** Read and classify an item's permissions into broad-audience lines. */
  private async _audiencesFor(client: IGraphClient, driveId: string, itemId: string, externalOnly: boolean): Promise<IAudience[]> {
    let perms: IGraphPermission[] = [];
    try {
      const res = await client.api(`/drives/${driveId}/items/${itemId}/permissions`).version('v1.0').get();
      perms = (res && res.value ? res.value : []) as IGraphPermission[];
    } catch {
      return [];
    }

    const out: IAudience[] = [];
    for (const p of perms) {
      if (p.roles && p.roles.indexOf('owner') >= 0) { continue; } // the user's own ownership

      const a = this._classify(p);
      if (!a) { continue; }
      // A permission inherited from the site cannot be safely removed on a single item
      // (the delete fails or breaks inheritance), so surface it but do not offer removal.
      if (p.inheritedFrom) { a.managed = true; a.permissionId = undefined; }
      if (externalOnly && !a.external) { continue; }
      out.push(a);
    }
    return out;
  }

  /** Turn one Graph permission into a plain-language audience, or undefined if it is not over-sharing. */
  private _classify(p: IGraphPermission): IAudience | undefined {
    // Sharing links.
    if (p.link && p.link.scope) {
      if (p.link.scope === 'anonymous') {
        return { kind: 'anyoneLink', label: 'Anyone with the link', external: true, risk: 'high', permissionId: p.id };
      }
      if (p.link.scope === 'organization') {
        return { kind: 'companyLink', label: 'Everyone in your company (link)', external: false, risk: 'medium', permissionId: p.id };
      }
      if (p.link.scope === 'users') {
        const ext = (p.grantedToIdentitiesV2 || []).filter((i) => this._isExternal(i));
        if (ext.length > 0) {
          return { kind: 'externalLink', label: `${this._nameOf(ext[0])} (external, link)`, external: true, risk: 'medium', permissionId: p.id };
        }
        return undefined; // a link to named colleagues is normal sharing
      }
    }

    // Direct grants.
    const identity = p.grantedToV2 || (p.grantedToIdentitiesV2 && p.grantedToIdentitiesV2[0]);
    if (identity) {
      const login = (identity.siteUser && identity.siteUser.loginName) || '';
      const display = this._nameOf(identity);
      if (this._isCompanyWide(display, login)) {
        return { kind: 'companyGroup', label: display || 'Everyone in your company', external: false, risk: 'medium', permissionId: p.id };
      }
      if (this._isExternal(identity)) {
        return { kind: 'externalUser', label: `${display} (external)`, external: true, risk: 'medium', permissionId: p.id };
      }
      return undefined; // a named colleague is normal sharing, not over-sharing
    }
    return undefined;
  }

  private _nameOf(i: IGraphIdentity): string {
    if (i.user && i.user.displayName) { return i.user.displayName; }
    if (i.user && i.user.email) { return i.user.email; }
    if (i.siteUser && i.siteUser.displayName) { return i.siteUser.displayName; }
    if (i.siteUser && i.siteUser.email) { return i.siteUser.email; }
    if (i.group && i.group.displayName) { return i.group.displayName; }
    return 'Someone';
  }

  private _isCompanyWide(display: string, login: string): boolean {
    const d = (display || '').toLowerCase();
    if (d === 'everyone' || d === 'everyone except external users') { return true; }
    // SharePoint claims for Everyone (c:0(.s|true) and Everyone-except-external (c:0-.f|rolemanager|spo-grid-all-users).
    const l = (login || '').toLowerCase();
    return l.indexOf('spo-grid-all-users') >= 0 || l === 'c:0(.s|true';
  }

  private _isExternal(i: IGraphIdentity): boolean {
    const login = (i.siteUser && i.siteUser.loginName) || '';
    if (login.toLowerCase().indexOf('#ext#') >= 0) { return true; }
    const email = (i.user && i.user.email) || (i.siteUser && i.siteUser.email) || '';
    const dom = (email.split('@')[1] || '').toLowerCase();
    if (!dom) { return false; }
    return !!this._myDomain && dom !== this._myDomain;
  }

  /** Tighten a share: remove one permission from an item in any drive. Needs Files.ReadWrite.All. */
  public async removeAudience(driveId: string, itemId: string, permissionId: string): Promise<void> {
    const client = await this._getClient();
    await client.api(`/drives/${driveId}/items/${itemId}/permissions/${permissionId}`).version('v1.0').delete();
  }
}
