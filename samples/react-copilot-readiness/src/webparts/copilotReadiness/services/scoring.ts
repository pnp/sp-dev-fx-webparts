import { SignalKey, SignalStatus, ISiteReadiness, BandKey } from '../models/IReadiness';

export interface ISignalDef {
  key: SignalKey;
  name: string;
  icon: string; // emoji placeholder; swap for a Fluent icon in the card if preferred
  defaultWeight: number;
  why: string;
  fix: string;
  format: (value: number) => string;
}

/** The signal catalogue — order, labels, default weights and remediation copy. */
export const SIGNAL_DEFS: ISignalDef[] = [
  {
    key: 'everyone', name: 'Shared with \u201CEveryone / EEEU\u201D', icon: '\uD83C\uDF10', defaultWeight: 20,
    why: 'Copilot can surface these files to anyone in the organisation.',
    fix: 'Replace Everyone/EEEU grants with specific groups.',
    format: (v) => `${v} locations`
  },
  {
    key: 'anon', name: 'Anonymous \u201CAnyone\u201D links', icon: '\uD83D\uDD17', defaultWeight: 18,
    why: 'Anyone-with-the-link content can appear in Copilot answers org-wide.',
    fix: 'Expire or revoke the anonymous links and tighten default sharing.',
    format: (v) => `${v} active`
  },
  {
    key: 'unlabeled', name: 'Unlabeled documents', icon: '\uD83C\uDFF7\uFE0F', defaultWeight: 18,
    why: 'Unlabeled content is returned without sensitivity controls applied.',
    fix: 'Apply sensitivity labels to the unlabeled docs, busiest libraries first.',
    format: (v) => `${v}%`
  },
  {
    key: 'guests', name: 'Guest / external users', icon: '\uD83D\uDC65', defaultWeight: 10,
    why: 'External guests widen what Copilot can retrieve on their behalf.',
    fix: 'Review guest access and remove stale external users.',
    format: (v) => `${v} users`
  },
  {
    key: 'inherit', name: 'Broken permission inheritance', icon: '\uD83E\uDDE9', defaultWeight: 10,
    why: 'Unique permissions are where surprise access usually hides.',
    fix: 'Re-inherit permissions on items with broken inheritance.',
    format: (v) => `${v} items`
  },
  {
    key: 'stale', name: 'Stale documents (>12 mo)', icon: '\uD83D\uDDD3\uFE0F', defaultWeight: 8,
    why: 'Copilot may answer from out-of-date documents.',
    fix: 'Archive or review stale documents.',
    format: (v) => `${v}%`
  }
];

export const STATUS_FACTOR: Record<SignalStatus, number> = { risk: 1, review: 0.5, ok: 0 };

export function defFor(key: SignalKey): ISignalDef {
  return SIGNAL_DEFS.filter((d) => d.key === key)[0];
}

/**
 * Score = 100 minus the weighted penalty of every failing signal.
 * `weights` overrides the per-signal default weight (from the property pane).
 */
export function computeScore(site: ISiteReadiness, weights?: Partial<Record<SignalKey, number>>): number {
  let penalty = 0;
  SIGNAL_DEFS.forEach((d) => {
    const sig = site.signals[d.key];
    if (!sig || sig.pending) { return; } // pending signals aren't measured yet
    const w = weights && typeof weights[d.key] === 'number' ? (weights[d.key] as number) : d.defaultWeight;
    penalty += w * STATUS_FACTOR[sig.status];
  });
  return Math.max(0, Math.round(100 - penalty));
}

/** Count of signals that actually have a measurement (not pending). */
export function measuredCount(site: ISiteReadiness): number {
  return SIGNAL_DEFS.filter((d) => site.signals[d.key] && !site.signals[d.key].pending).length;
}

export interface IBand {
  key: BandKey;
  label: string;
  sub: string;
}

export interface IThresholds {
  readyAt: number;
  attentionAt: number;
}

export function bandFor(score: number, t: IThresholds): IBand {
  if (score >= t.readyAt) {
    return {
      key: 'ok', label: 'Ready for Copilot',
      sub: 'Oversharing and unlabeled-data risks are within a safe range. Keep monitoring as content changes.'
    };
  }
  if (score >= t.attentionAt) {
    return {
      key: 'review', label: 'Needs attention',
      sub: 'Some signals should be reviewed before turning Copilot on for this site.'
    };
  }
  return {
    key: 'risk', label: 'At risk',
    sub: 'This site has broad oversharing and unlabeled content. Resolve the items below before enabling Copilot.'
  };
}

/** The highest-priority failing signal on a site (risk before review, heavier weight first). */
export function topRisk(site: ISiteReadiness): ISignalDef | undefined {
  let best: { def: ISignalDef; rank: number } | undefined;
  SIGNAL_DEFS.forEach((d) => {
    const sig = site.signals[d.key];
    if (!sig || sig.pending || sig.status === 'ok') { return; }
    const rank = (sig.status === 'risk' ? 2000 : 1000) + d.defaultWeight;
    if (!best || rank > best.rank) { best = { def: d, rank }; }
  });
  return best ? best.def : undefined;
}

/** Up to three remediation actions, ranked by severity then weight. */
export function fixFirst(site: ISiteReadiness): ISignalDef[] {
  return SIGNAL_DEFS
    .filter((d) => site.signals[d.key] && !site.signals[d.key].pending && site.signals[d.key].status !== 'ok')
    .sort((a, b) => {
      const sa = site.signals[a.key].status === 'risk' ? 1 : 0;
      const sb = site.signals[b.key].status === 'risk' ? 1 : 0;
      return (sb - sa) || (b.defaultWeight - a.defaultWeight);
    })
    .slice(0, 3);
}
