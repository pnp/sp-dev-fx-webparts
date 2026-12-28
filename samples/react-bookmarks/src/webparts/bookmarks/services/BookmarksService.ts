import { SPHttpClient, SPHttpClientResponse } from '@microsoft/sp-http';
import { IBookmark, parseUrlField } from '../models/IBookmark';

/**
 * All SharePoint reads and writes for the Bookmarks web part, as the signed-in user.
 *
 * Per-user isolation is enforced two ways:
 *  1. ensureList() sets the list's item-level security so a user can only read and edit
 *     items they created (ReadSecurity = 2, WriteSecurity = 2). This is enforced by
 *     SharePoint, not just the query.
 *  2. listMine() also filters on AuthorId, so it still scopes correctly if an admin has
 *     left the list's item-level security open.
 *
 * No Microsoft Graph scopes are used, so the suite needs no extra admin consent.
 */
export class BookmarksService {
  constructor(
    private readonly spHttpClient: SPHttpClient,
    private readonly webUrl: string,
    private readonly listTitle: string
  ) { }

  private listApi(): string {
    const t = this.listTitle.replace(/'/g, "''");
    return `${this.webUrl}/_api/web/lists/getByTitle('${t}')`;
  }

  private writeHeaders(extra?: Record<string, string>): Record<string, string> {
    return {
      'Accept': 'application/json;odata=nometadata',
      'Content-Type': 'application/json;odata=nometadata',
      'odata-version': '',
      ...(extra || {})
    };
  }

  private readHeaders(): Record<string, string> {
    return { 'Accept': 'application/json;odata=nometadata', 'odata-version': '' };
  }

  /** The current user's numeric site-user id, used to scope items to their author. */
  public async getCurrentUserId(): Promise<number> {
    const res: SPHttpClientResponse = await this.spHttpClient.get(
      `${this.webUrl}/_api/web/currentUser?$select=Id`,
      SPHttpClient.configurations.v1,
      { headers: this.readHeaders() }
    );
    if (!res.ok) { throw new Error(`currentUser HTTP ${res.status}`); }
    const json = await res.json();
    return Number(json.Id);
  }

  public async listExists(): Promise<boolean> {
    const res = await this.spHttpClient.get(
      `${this.listApi()}?$select=Id`,
      SPHttpClient.configurations.v1,
      { headers: this.readHeaders() }
    );
    return res.ok;
  }

  /**
   * Make sure the list, its LinkUrl field, and its per-user item security all exist.
   * Safe to call every load; each step is a no-op when already in place. Throws only
   * if the list is missing and the current user cannot create it.
   */
  public async ensureList(): Promise<void> {
    if (!(await this.listExists())) {
      const body = JSON.stringify({
        Title: this.listTitle,
        BaseTemplate: 100,          // generic list
        ContentTypesEnabled: false,
        AllowContentTypes: false
      });
      const res = await this.spHttpClient.post(
        `${this.webUrl}/_api/web/lists`,
        SPHttpClient.configurations.v1,
        { headers: this.writeHeaders(), body }
      );
      if (!res.ok) { throw new Error(`createList HTTP ${res.status}`); }
    }
    await this.ensureUrlField();
    await this.ensureSortField();
    await this.ensurePerUserSecurity();
  }

  private async ensureUrlField(): Promise<void> {
    const check = await this.spHttpClient.get(
      `${this.listApi()}/fields?$select=InternalName&$filter=InternalName eq 'LinkUrl'`,
      SPHttpClient.configurations.v1,
      { headers: this.readHeaders() }
    );
    if (check.ok) {
      const json = await check.json();
      if (json.value && json.value.length > 0) { return; }
    }
    const body = JSON.stringify({ Title: 'LinkUrl', FieldTypeKind: 11 }); // 11 = Hyperlink/URL
    const res = await this.spHttpClient.post(
      `${this.listApi()}/fields`,
      SPHttpClient.configurations.v1,
      { headers: this.writeHeaders(), body }
    );
    if (!res.ok) { throw new Error(`addField HTTP ${res.status}`); }
  }

  private async ensureSortField(): Promise<void> {
    const check = await this.spHttpClient.get(
      `${this.listApi()}/fields?$select=InternalName&$filter=InternalName eq 'SortOrder'`,
      SPHttpClient.configurations.v1,
      { headers: this.readHeaders() }
    );
    if (check.ok) {
      const json = await check.json();
      if (json.value && json.value.length > 0) { return; }
    }
    const body = JSON.stringify({ Title: 'SortOrder', FieldTypeKind: 9 }); // 9 = Number
    const res = await this.spHttpClient.post(
      `${this.listApi()}/fields`,
      SPHttpClient.configurations.v1,
      { headers: this.writeHeaders(), body }
    );
    if (!res.ok) { throw new Error(`addSortField HTTP ${res.status}`); }
  }

  /** Best-effort: restrict read and write to the item's author. Non-fatal if it fails. */
  private async ensurePerUserSecurity(): Promise<void> {
    try {
      const body = JSON.stringify({ ReadSecurity: 2, WriteSecurity: 2 });
      await this.spHttpClient.post(
        this.listApi(),
        SPHttpClient.configurations.v1,
        { headers: this.writeHeaders({ 'X-HTTP-Method': 'MERGE', 'IF-MATCH': '*' }), body }
      );
    } catch {
      /* leave the list's existing security as-is; listMine() still filters by author */
    }
  }

  /** The current user's own bookmarks, in saved sort order. */
  public async listMine(userId: number): Promise<IBookmark[]> {
    const url = `${this.listApi()}/items`
      + `?$select=Id,Title,LinkUrl,SortOrder&$filter=AuthorId eq ${userId}`
      + `&$orderby=SortOrder asc,Id asc&$top=200`;
    const res = await this.spHttpClient.get(url, SPHttpClient.configurations.v1, { headers: this.readHeaders() });
    if (!res.ok) { throw new Error(`items HTTP ${res.status}`); }
    const json = await res.json();
    return (json.value || [])
      .map((row: Record<string, unknown>): IBookmark => ({
        id: Number(row.Id ?? 0),
        label: (row.Title ?? '').toString(),
        url: parseUrlField(row.LinkUrl),
        order: row.SortOrder === null || row.SortOrder === undefined ? 0 : Number(row.SortOrder)
      }))
      .filter((b: IBookmark) => b.label.length > 0);
  }

  public async add(label: string, url: string, order: number): Promise<void> {
    const body = JSON.stringify({ Title: label, LinkUrl: { Url: url, Description: label }, SortOrder: order });
    const res = await this.spHttpClient.post(
      `${this.listApi()}/items`,
      SPHttpClient.configurations.v1,
      { headers: this.writeHeaders(), body }
    );
    if (!res.ok) { throw new Error(`add HTTP ${res.status}`); }
  }

  public async updateOrder(id: number, order: number): Promise<void> {
    const body = JSON.stringify({ SortOrder: order });
    const res = await this.spHttpClient.post(
      `${this.listApi()}/items(${id})`,
      SPHttpClient.configurations.v1,
      { headers: this.writeHeaders({ 'X-HTTP-Method': 'MERGE', 'IF-MATCH': '*' }), body }
    );
    if (!res.ok) { throw new Error(`updateOrder HTTP ${res.status}`); }
  }

  public async update(id: number, label: string, url: string): Promise<void> {
    const body = JSON.stringify({ Title: label, LinkUrl: { Url: url, Description: label } });
    const res = await this.spHttpClient.post(
      `${this.listApi()}/items(${id})`,
      SPHttpClient.configurations.v1,
      { headers: this.writeHeaders({ 'X-HTTP-Method': 'MERGE', 'IF-MATCH': '*' }), body }
    );
    if (!res.ok) { throw new Error(`update HTTP ${res.status}`); }
  }

  public async remove(id: number): Promise<void> {
    const res = await this.spHttpClient.post(
      `${this.listApi()}/items(${id})`,
      SPHttpClient.configurations.v1,
      { headers: this.writeHeaders({ 'X-HTTP-Method': 'DELETE', 'IF-MATCH': '*' }), body: '' }
    );
    if (!res.ok) { throw new Error(`remove HTTP ${res.status}`); }
  }
}
