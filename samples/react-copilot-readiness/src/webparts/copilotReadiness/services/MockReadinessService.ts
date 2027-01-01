import { IReadinessService } from './IReadinessService';
import {
  ISiteReadiness, ITenantReadiness, ISignalResult, SignalKey, SignalStatus, IEvidenceItem
} from '../models/IReadiness';

function sig(key: SignalKey, value: number, status: SignalStatus, items?: IEvidenceItem[]): ISignalResult {
  return { key, value, status, items };
}

function site(
  name: string, url: string, scanned: string,
  s: { [K in SignalKey]: ISignalResult }, isHome?: boolean
): ISiteReadiness {
  return { name, url, scanned, isHome, signals: s };
}

// Evidence samples for the home site, so the drill-down has something to show.
const everyoneItems: IEvidenceItem[] = [
  { title: 'Campaign Assets', url: '#', detail: 'Everyone Except External Users \u00B7 Edit' },
  { title: 'Shared/Brand Kit', url: '#', detail: 'Everyone \u00B7 Read' },
  { title: 'Reports/FY26', url: '#', detail: 'Everyone Except External Users \u00B7 Read' }
];
const anonItems: IEvidenceItem[] = [
  { title: 'Pricing-2026.xlsx', url: '#', detail: 'Anyone link \u00B7 Edit \u00B7 no expiry' },
  { title: 'Launch-deck.pptx', url: '#', detail: 'Anyone link \u00B7 View \u00B7 expires 12 Feb' },
  { title: 'Roadmap.docx', url: '#', detail: 'Anyone link \u00B7 View \u00B7 no expiry' }
];

/** Mock data that mirrors the HTML prototype. Used in demos and the workbench. */
export class MockReadinessService implements IReadinessService {

  private _sites(): ISiteReadiness[] {
    return [
      site('Marketing & Sales', 'marketing.contoso.sharepoint.com', 'live \u00B7 just now', {
        everyone: sig('everyone', 3, 'risk', everyoneItems),
        anon: sig('anon', 7, 'risk', anonItems),
        unlabeled: sig('unlabeled', 68, 'risk'),
        guests: sig('guests', 12, 'review'),
        inherit: sig('inherit', 14, 'review'),
        stale: sig('stale', 23, 'review')
      }, true),
      site('HR Portal', 'hr.contoso.sharepoint.com', '02:14', {
        everyone: sig('everyone', 0, 'ok'), anon: sig('anon', 2, 'review'), unlabeled: sig('unlabeled', 54, 'risk'),
        guests: sig('guests', 3, 'review'), inherit: sig('inherit', 6, 'review'), stale: sig('stale', 11, 'review')
      }),
      site('Finance', 'finance.contoso.sharepoint.com', '02:06', {
        everyone: sig('everyone', 0, 'ok'), anon: sig('anon', 0, 'ok'), unlabeled: sig('unlabeled', 9, 'review'),
        guests: sig('guests', 1, 'review'), inherit: sig('inherit', 2, 'review'), stale: sig('stale', 4, 'ok')
      }),
      site('Engineering Wiki', 'eng.contoso.sharepoint.com', '02:21', {
        everyone: sig('everyone', 1, 'risk'), anon: sig('anon', 9, 'risk'), unlabeled: sig('unlabeled', 33, 'review'),
        guests: sig('guests', 18, 'risk'), inherit: sig('inherit', 8, 'review'), stale: sig('stale', 15, 'review')
      }),
      site('Legal', 'legal.contoso.sharepoint.com', '02:03', {
        everyone: sig('everyone', 0, 'ok'), anon: sig('anon', 0, 'ok'), unlabeled: sig('unlabeled', 3, 'ok'),
        guests: sig('guests', 0, 'ok'), inherit: sig('inherit', 1, 'review'), stale: sig('stale', 6, 'ok')
      }),
      site('Project Atlas', 'atlas.contoso.sharepoint.com', '02:33', {
        everyone: sig('everyone', 2, 'risk'), anon: sig('anon', 4, 'review'), unlabeled: sig('unlabeled', 47, 'risk'),
        guests: sig('guests', 6, 'review'), inherit: sig('inherit', 19, 'risk'), stale: sig('stale', 28, 'review')
      }),
      site('Comms / Intranet', 'intranet.contoso.sharepoint.com', '02:11', {
        everyone: sig('everyone', 0, 'ok'), anon: sig('anon', 3, 'review'), unlabeled: sig('unlabeled', 21, 'review'),
        guests: sig('guests', 2, 'review'), inherit: sig('inherit', 4, 'review'), stale: sig('stale', 9, 'review')
      }),
      site('IT Knowledge Base', 'itkb.contoso.sharepoint.com', '02:19', {
        everyone: sig('everyone', 0, 'ok'), anon: sig('anon', 1, 'review'), unlabeled: sig('unlabeled', 12, 'review'),
        guests: sig('guests', 4, 'review'), inherit: sig('inherit', 3, 'review'), stale: sig('stale', 41, 'risk')
      }),
      site('Operations', 'ops.contoso.sharepoint.com', '02:27', {
        everyone: sig('everyone', 1, 'risk'), anon: sig('anon', 2, 'review'), unlabeled: sig('unlabeled', 38, 'risk'),
        guests: sig('guests', 9, 'review'), inherit: sig('inherit', 7, 'review'), stale: sig('stale', 19, 'review')
      }),
      site('Executive', 'exec.contoso.sharepoint.com', '02:02', {
        everyone: sig('everyone', 0, 'ok'), anon: sig('anon', 0, 'ok'), unlabeled: sig('unlabeled', 7, 'review'),
        guests: sig('guests', 2, 'review'), inherit: sig('inherit', 0, 'ok'), stale: sig('stale', 3, 'ok')
      }),
      site('Partner Collaboration', 'partners.contoso.sharepoint.com', '02:29', {
        everyone: sig('everyone', 0, 'ok'), anon: sig('anon', 5, 'review'), unlabeled: sig('unlabeled', 29, 'review'),
        guests: sig('guests', 34, 'risk'), inherit: sig('inherit', 5, 'review'), stale: sig('stale', 12, 'review')
      }),
      site('Training', 'training.contoso.sharepoint.com', '02:16', {
        everyone: sig('everyone', 0, 'ok'), anon: sig('anon', 1, 'review'), unlabeled: sig('unlabeled', 18, 'review'),
        guests: sig('guests', 3, 'review'), inherit: sig('inherit', 2, 'review'), stale: sig('stale', 7, 'ok')
      })
    ];
  }

  public getSiteReadiness(): Promise<ISiteReadiness> {
    const home = this._sites().filter((x) => x.isHome)[0];
    return Promise.resolve(home);
  }

  public getTenantReadiness(): Promise<ITenantReadiness> {
    return Promise.resolve({
      tenantUrl: 'contoso.sharepoint.com',
      collectorRan: 'last night 02:00',
      sites: this._sites()
    });
  }
}
