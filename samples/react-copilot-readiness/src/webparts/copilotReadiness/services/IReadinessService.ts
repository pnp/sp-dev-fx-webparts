import { ISiteReadiness, ITenantReadiness } from '../models/IReadiness';

/**
 * Abstracts where readiness data comes from, so the UI never knows whether it is
 * reading a site live, a cached governance list, or mock data.
 */
export interface IReadinessService {
  /** Readiness for the current site. */
  getSiteReadiness(): Promise<ISiteReadiness>;

  /** Tenant-wide readiness (one scored row per site) from the governance list. */
  getTenantReadiness(): Promise<ITenantReadiness>;
}
