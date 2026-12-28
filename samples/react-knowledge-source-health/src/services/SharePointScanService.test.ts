jest.mock('@microsoft/sp-http', () => ({ SPHttpClient: { configurations: { v1: {} } } }));

import { SPHttpClient } from '@microsoft/sp-http';
import { SharePointScanService } from './SharePointScanService';
import { ILibrarySummary } from '../models/ScanTypes';

interface IFakeResponse {
  status: number;
  body: unknown;
}

/** A stand-in for SPHttpClient that answers each GET from a queue and records the URLs asked for. */
const fakeClient = (responses: IFakeResponse[]): { client: SPHttpClient; urls: string[] } => {
  const urls: string[] = [];
  const client = {
    get: async (url: string) => {
      urls.push(url);
      const next = responses.shift();
      if (!next) {
        throw new Error(`unexpected request ${url}`);
      }
      return {
        ok: next.status >= 200 && next.status < 300,
        status: next.status,
        statusText: String(next.status),
        json: async () => next.body,
        text: async () => JSON.stringify(next.body)
      };
    }
  } as unknown as SPHttpClient;
  return { client, urls };
};

const items = (count: number, from: number = 1): unknown[] =>
  Array.from({ length: count }, (_, i) => ({
    Id: from + i,
    FileLeafRef: `doc-${from + i}.docx`,
    FileRef: `/sites/demo/Shared Documents/doc-${from + i}.docx`,
    Modified: '2026-12-01T00:00:00Z',
    File: { Length: 1024 }
  }));

const library: ILibrarySummary = {
  id: '00000000-0000-0000-0000-000000000001',
  title: 'Documents',
  webUrl: 'https://contoso.sharepoint.com/sites/demo/Shared Documents',
  itemCount: 50,
  isPagesLibrary: false
};

describe('SharePointScanService', () => {
  it('does not report truncation when the library holds exactly the limit', async () => {
    const { client } = fakeClient([{ status: 200, body: { value: items(50) } }]);
    const service = new SharePointScanService(client, 'https://contoso.sharepoint.com/sites/demo');

    const facts = await service.scanLibrary(library, 50);

    expect(facts.documents.length).toBe(50);
    expect(facts.truncated).toBe(false);
  });

  it('reports truncation when another page exists past the limit', async () => {
    const { client } = fakeClient([
      { status: 200, body: { value: items(50), '@odata.nextLink': 'https://contoso.sharepoint.com/next' } }
    ]);
    const service = new SharePointScanService(client, 'https://contoso.sharepoint.com/sites/demo');

    const facts = await service.scanLibrary({ ...library, itemCount: 51 }, 50);

    expect(facts.documents.length).toBe(50);
    expect(facts.truncated).toBe(true);
  });

  it('reports truncation when a page holds more than the limit', async () => {
    const { client } = fakeClient([{ status: 200, body: { value: items(60) } }]);
    const service = new SharePointScanService(client, 'https://contoso.sharepoint.com/sites/demo');

    const facts = await service.scanLibrary({ ...library, itemCount: 60 }, 50);

    expect(facts.documents.length).toBe(50);
    expect(facts.truncated).toBe(true);
  });

  it('falls back without the label column when SharePoint rejects it as a bad request', async () => {
    const { client, urls } = fakeClient([
      { status: 400, body: { 'odata.error': { message: { value: "Column '_DisplayName' does not exist." } } } },
      { status: 200, body: { value: items(3) } }
    ]);
    const service = new SharePointScanService(client, 'https://contoso.sharepoint.com/sites/demo');

    const facts = await service.scanLibrary({ ...library, itemCount: 3 }, 50);

    expect(urls[0]).toContain('_DisplayName');
    expect(urls[1]).not.toContain('_DisplayName');
    expect(facts.sensitivityLabelsAvailable).toBe(false);
    expect(facts.documents.length).toBe(3);
  });

  it('does not mark labels unavailable when the request was throttled', async () => {
    const { client } = fakeClient([{ status: 429, body: { error: 'Too many requests' } }]);
    const service = new SharePointScanService(client, 'https://contoso.sharepoint.com/sites/demo');

    await expect(service.scanLibrary(library, 50)).rejects.toThrow('429');
  });
});
