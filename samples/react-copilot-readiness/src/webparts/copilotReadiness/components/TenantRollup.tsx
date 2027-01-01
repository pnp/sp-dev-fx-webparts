import * as React from 'react';
import styles from './CopilotReadiness.module.scss';
import { ITenantReadiness, ISiteReadiness, SignalKey } from '../models/IReadiness';
import { IThresholds, computeScore, bandFor, topRisk } from '../services/scoring';
import Gauge from './Gauge';

export interface ITenantRollupProps {
  tenant: ITenantReadiness;
  weights: Record<SignalKey, number>;
  thresholds: IThresholds;
  onSelect: (site: ISiteReadiness) => void;
}

const PILL_TEXT = { ok: 'OK', review: 'Review', risk: 'Risk' };
const PILL_ICON = { ok: '\u2713', review: '!', risk: '\u2715' };

const S = styles as { [key: string]: string };
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

const TenantRollup: React.FC<ITenantRollupProps> = ({ tenant, weights, thresholds, onSelect }) => {
  const scored = tenant.sites.map((s) => ({ site: s, score: computeScore(s, weights) }));
  const avg = Math.round(scored.reduce((a, x) => a + x.score, 0) / (scored.length || 1));
  const avgBand = bandFor(avg, thresholds);

  const counts = { ok: 0, review: 0, risk: 0 };
  scored.forEach((x) => { counts[bandFor(x.score, thresholds).key]++; });
  const total = scored.length || 1;

  const sorted = scored.slice().sort((a, b) => a.score - b.score);

  return (
    <div>
      <p className={styles.ctx}>
        Tenant: <b>{tenant.tenantUrl}</b> &middot; {tenant.sites.length} sites &middot;{' '}
        collector last ran <b>{tenant.collectorRan}</b>
      </p>

      <section className={styles.hero}>
        <Gauge score={avg} band={avgBand.key} small />
        <div className={`${styles.heroBody} ${styles.dist}`}>
          <span className={`${styles.verdict} ${S['verdict' + cap(avgBand.key)]}`}>
            <span className={styles.dot} />Tenant: {avgBand.label}
          </span>
          <div className={styles.chips}>
            <div className={`${styles.chip} ${styles.chipOk}`}><span className={styles.chipN}>{counts.ok}</span><span className={styles.chipL}>READY</span></div>
            <div className={`${styles.chip} ${styles.chipReview}`}><span className={styles.chipN}>{counts.review}</span><span className={styles.chipL}>ATTENTION</span></div>
            <div className={`${styles.chip} ${styles.chipRisk}`}><span className={styles.chipN}>{counts.risk}</span><span className={styles.chipL}>AT RISK</span></div>
          </div>
          <div className={styles.distbar} aria-hidden="true">
            <i className={styles.barOk} style={{ width: `${counts.ok / total * 100}%` }} />
            <i className={styles.barReview} style={{ width: `${counts.review / total * 100}%` }} />
            <i className={styles.barRisk} style={{ width: `${counts.risk / total * 100}%` }} />
          </div>
        </div>
      </section>

      <p className={styles.secLabel}>Sites &mdash; highest risk first</p>
      <div className={styles.table}>
        <div className={styles.thead}>
          <span>Site</span><span>Readiness</span><span>Top risk</span><span className={styles.alignEnd}>Scanned</span>
        </div>
        {sorted.map(({ site, score }) => {
          const bandKey = bandFor(score, thresholds).key;
          const tr = topRisk(site);
          const trStatus = tr ? site.signals[tr.key].status : 'ok';
          return (
            <button key={site.url} className={styles.row} onClick={() => onSelect(site)}>
              <span className={styles.cellSite}>
                <span className={styles.rowName}>{site.name}</span>
                <span className={styles.rowUrl}>{site.url}</span>
              </span>
              <span className={styles.cellScore}>
                <span className={`${styles.sv} ${S['ink' + cap(bandKey)]}`}>{score}</span>
                <span className={styles.meter}><i className={S['band' + cap(bandKey)]} style={{ width: `${score}%` }} /></span>
              </span>
              <span className={styles.cellRisk}>
                <span className={`${styles.pill} ${S['pill' + cap(trStatus)]}`}>
                  <span aria-hidden="true">{PILL_ICON[trStatus]}</span>{PILL_TEXT[trStatus]}
                </span>
                <span>{tr ? tr.name : 'No outstanding risks'}</span>
              </span>
              <span className={styles.cellScan}>{site.scanned} <span className={styles.chev}>&rsaquo;</span></span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default TenantRollup;
