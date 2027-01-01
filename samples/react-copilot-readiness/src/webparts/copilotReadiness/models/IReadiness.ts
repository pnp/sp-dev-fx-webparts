/** The six governance signals the readiness score is built from. */
export type SignalKey = 'everyone' | 'anon' | 'unlabeled' | 'guests' | 'inherit' | 'stale';

/** Status of a single signal on a site. */
export type SignalStatus = 'ok' | 'review' | 'risk';

/** A verdict band for a computed score. */
export type BandKey = 'ok' | 'review' | 'risk';

/**
 * One underlying item behind a signal count — the "evidence" a site owner drills
 * into (e.g. the actual library shared with Everyone, the specific anonymous link).
 * Only ever contains items the current user is permitted to see.
 */
export interface IEvidenceItem {
  title: string;
  url: string;
  detail: string; // e.g. "Everyone Except External Users · Edit" or "Anyone link · expires 12 Feb"
}

/** The result of evaluating one signal on a site. */
export interface ISignalResult {
  key: SignalKey;
  /** The headline number shown on the card (count or percentage). */
  value: number;
  status: SignalStatus;
  /** Sample of the underlying items. Optional — tenant/cached rows may omit it. */
  items?: IEvidenceItem[];
  /** True when this signal could not be measured (not yet granted, failed, or not collected). Shown muted, excluded from score. */
  pending?: boolean;
  /** Optional human-readable reason shown on a pending/muted card (e.g. "Waiting on the Sites.Read.All permission"). */
  note?: string;
}

/** Readiness for a single site. */
export interface ISiteReadiness {
  name: string;
  url: string;
  /** When this data was captured — "live · just now" for site scope, a time for cached. */
  scanned: string;
  isHome?: boolean;
  signals: Record<SignalKey, ISignalResult>;
}

/** Tenant-wide readiness read from the governance list. */
export interface ITenantReadiness {
  tenantUrl: string;
  /** When the collector last ran. */
  collectorRan: string;
  sites: ISiteReadiness[];
}
