import * as React from 'react';
import styles from './CopilotReadiness.module.scss';
import { ISiteReadiness, SignalKey } from '../models/IReadiness';
import { IThresholds, SIGNAL_DEFS, computeScore, bandFor, fixFirst, measuredCount } from '../services/scoring';
import Gauge from './Gauge';
import SignalCard from './SignalCard';

const S = styles as { [key: string]: string };
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export interface ISiteDetailProps {
  site: ISiteReadiness;
  weights: Record<SignalKey, number>;
  thresholds: IThresholds;
  /** true for the live current-site view; false/undefined for a cached tenant drill-down. */
  live?: boolean;
  /** when provided, shows a "back to tenant" link. */
  onBack?: () => void;
}

const SiteDetail: React.FC<ISiteDetailProps> = ({ site, weights, thresholds, live, onBack }) => {
  const score = computeScore(site, weights);
  const band = bandFor(score, thresholds);
  const fixes = fixFirst(site);
  const canDrill = !!live; // live site = can show real items; cached tenant = hint only
  const measured = measuredCount(site);
  const totalSignals = SIGNAL_DEFS.length;

  return (
    <div>
      {onBack &&
        <button className={styles.back} onClick={onBack}>&larr; Back to tenant</button>}

      <p className={styles.ctx}>
        Site: <b>{site.name}</b> &middot; {site.url} &middot;{' '}
        {live
          ? <span className={styles.live}><span className={styles.liveDot} />Scanned live &middot; just now</span>
          : <>Cached &middot; scanned {site.scanned}</>}
      </p>

      <section className={styles.hero}>
        <Gauge score={score} band={band.key} />
        <div className={styles.heroBody}>
          <span className={`${styles.verdict} ${S['verdict' + cap(band.key)]}`}>
            <span className={styles.dot} />{band.label}
          </span>
          <p className={styles.heroSub}>{band.sub}</p>
          {measured < totalSignals &&
            <p className={styles.previewNote}>
              Preview: score reflects {measured} of {totalSignals} signals that are live. The rest are pending implementation.
            </p>}
        </div>
      </section>

      <p className={styles.secLabel}>Readiness signals</p>
      <div className={styles.signals}>
        {SIGNAL_DEFS.map((def) =>
          <SignalCard key={def.key} def={def} result={site.signals[def.key]} canDrill={canDrill} />)}
      </div>

      <div className={styles.fix}>
        {fixes.length === 0
          ? <div className={styles.fixDone}>&#10003; No outstanding risks &mdash; re-scan on a schedule to keep the score current.</div>
          : <>
            <h3>What to fix first</h3>
            <p className={styles.fixLead}>Highest-impact actions for this site&rsquo;s score.</p>
            <ol className={styles.fixList}>
              {fixes.map((d) => <li key={d.key}>{d.fix}</li>)}
            </ol>
          </>}
      </div>
    </div>
  );
};

export default SiteDetail;
