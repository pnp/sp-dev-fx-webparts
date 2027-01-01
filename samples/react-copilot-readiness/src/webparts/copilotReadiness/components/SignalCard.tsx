import * as React from 'react';
import { useState } from 'react';
import styles from './CopilotReadiness.module.scss';
import { ISignalResult } from '../models/IReadiness';
import { ISignalDef } from '../services/scoring';

export interface ISignalCardProps {
  def: ISignalDef;
  result: ISignalResult;
  /** When false (e.g. tenant/cached), drill-down shows an "open in site" hint instead of items. */
  canDrill: boolean;
}

const PILL_TEXT = { ok: 'OK', review: 'Review', risk: 'Risk' };
const PILL_ICON = { ok: '\u2713', review: '!', risk: '\u2715' };

const S = styles as { [key: string]: string };
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

const SignalCard: React.FC<ISignalCardProps> = ({ def, result, canDrill }) => {
  const [open, setOpen] = useState(false);
  const st = result.status;
  const hasItems = !!(result.items && result.items.length);
  const expandable = st !== 'ok' && (hasItems || !canDrill);

  // Not-yet-implemented collector: show the signal muted, no number, no drill.
  if (result.pending) {
    return (
      <div className={`${styles.sig} ${styles.sigPending}`}>
        <div className={styles.sigHead}>
          <span className={styles.sigIco} aria-hidden="true">{def.icon}</span>
          <span className={styles.sigName}>{def.name}</span>
          <span className={`${styles.pill} ${styles.pillPending}`}>Pending</span>
        </div>
        <div className={`${styles.sigVal} ${styles.inkPending}`}>&mdash;</div>
        <p className={styles.sigWhy}>{result.note || 'Not yet measured.'}</p>
      </div>
    );
  }

  return (
    <div className={`${styles.sig} ${st === 'risk' ? styles.sigRisk : ''}`}>
      <div className={styles.sigHead}>
        <span className={styles.sigIco} aria-hidden="true">{def.icon}</span>
        <span className={styles.sigName}>{def.name}</span>
        <span className={`${styles.pill} ${S['pill' + cap(st)]}`}>
          <span aria-hidden="true">{PILL_ICON[st]}</span>{PILL_TEXT[st]}
        </span>
      </div>

      <div className={`${styles.sigVal} ${S['ink' + cap(st)]}`}>{def.format(result.value)}</div>
      <p className={styles.sigWhy}>{def.why}</p>

      {expandable &&
        <button
          className={styles.drillToggle}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? 'Hide details' : 'View details'} {open ? '\u25B4' : '\u25BE'}
        </button>
      }

      {expandable && open &&
        <div className={styles.drill}>
          {hasItems
            ? (result.items || []).map((it, i) =>
              <a key={i} className={styles.drillItem} href={it.url}>
                <span className={styles.drillTitle}>{it.title}</span>
                <span className={styles.drillDetail}>{it.detail}</span>
              </a>)
            : <p className={styles.drillHint}>Item-level evidence lives on the site. Open the site to view the specific items.</p>
          }
        </div>
      }
    </div>
  );
};

export default SignalCard;
