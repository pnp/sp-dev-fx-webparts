import {
  computeScore, measuredCount, bandFor, topRisk, fixFirst, defFor, SIGNAL_DEFS, STATUS_FACTOR
} from '../src/webparts/copilotReadiness/services/scoring';
import { ISiteReadiness, ISignalResult, SignalKey, SignalStatus } from '../src/webparts/copilotReadiness/models/IReadiness';

const ALL_KEYS: SignalKey[] = ['everyone', 'anon', 'unlabeled', 'guests', 'inherit', 'stale'];

/** Default weights, straight from the catalogue (everyone 20 · anon 18 · unlabeled 18 · guests 10 · inherit 10 · stale 8). */
const W: Record<SignalKey, number> = ALL_KEYS.reduce((acc, k) => {
  acc[k] = defFor(k).defaultWeight;
  return acc;
}, {} as Record<SignalKey, number>);

interface ISigSpec { status: SignalStatus; value?: number; pending?: boolean; }

/** Build a site whose signals default to ok; override per key. */
function site(overrides: Partial<Record<SignalKey, ISigSpec>> = {}): ISiteReadiness {
  const signals = {} as Record<SignalKey, ISignalResult>;
  ALL_KEYS.forEach((k) => {
    const o = overrides[k];
    signals[k] = o
      ? { key: k, value: o.value ?? 0, status: o.status, pending: o.pending }
      : { key: k, value: 0, status: 'ok' };
  });
  return { name: 'Test site', url: 'contoso.sharepoint.com/sites/test', scanned: '', signals };
}

describe('STATUS_FACTOR', () => {
  it('weights risk full, review half, ok zero', () => {
    expect(STATUS_FACTOR.risk).toBe(1);
    expect(STATUS_FACTOR.review).toBe(0.5);
    expect(STATUS_FACTOR.ok).toBe(0);
  });
});

describe('computeScore', () => {
  it('returns 100 when every signal is ok', () => {
    expect(computeScore(site())).toBe(100);
  });

  it('subtracts a full weight for a risk signal', () => {
    expect(computeScore(site({ everyone: { status: 'risk' } }))).toBe(100 - W.everyone); // 80
  });

  it('subtracts half a weight for a review signal', () => {
    expect(computeScore(site({ everyone: { status: 'review' } }))).toBe(100 - W.everyone / 2); // 90
  });

  it('sums penalties across multiple signals', () => {
    const s = site({ everyone: { status: 'risk' }, unlabeled: { status: 'review' } });
    expect(computeScore(s)).toBe(100 - W.everyone - W.unlabeled / 2); // 100 - 20 - 9 = 71
  });

  it('excludes pending signals from the penalty', () => {
    const s = site({ everyone: { status: 'risk', pending: true } });
    expect(computeScore(s)).toBe(100);
  });

  it('honours weight overrides from the property pane', () => {
    const s = site({ everyone: { status: 'risk' } });
    expect(computeScore(s, { everyone: 30 })).toBe(70);
  });

  it('never goes below 0', () => {
    const s = site({ everyone: { status: 'risk' } });
    expect(computeScore(s, { everyone: 250 })).toBe(0);
  });

  it('bottoms out at 16 when all six signals are at risk (default weights)', () => {
    const allRisk = ALL_KEYS.reduce((acc, k) => {
      acc[k] = { status: 'risk' as SignalStatus };
      return acc;
    }, {} as Partial<Record<SignalKey, ISigSpec>>);
    // total default weight = 20+18+18+10+10+8 = 84
    expect(computeScore(site(allRisk))).toBe(16);
  });
});

describe('measuredCount', () => {
  it('counts all six when none are pending', () => {
    expect(measuredCount(site())).toBe(6);
  });

  it('excludes pending signals', () => {
    const s = site({ anon: { status: 'ok', pending: true }, everyone: { status: 'risk', pending: true } });
    expect(measuredCount(s)).toBe(4);
  });
});

describe('bandFor', () => {
  const t = { readyAt: 80, attentionAt: 50 };

  it('is ok at or above readyAt', () => {
    expect(bandFor(80, t).key).toBe('ok');
    expect(bandFor(100, t).key).toBe('ok');
  });

  it('is review between attentionAt and readyAt', () => {
    expect(bandFor(79, t).key).toBe('review');
    expect(bandFor(50, t).key).toBe('review');
  });

  it('is risk below attentionAt', () => {
    expect(bandFor(49, t).key).toBe('risk');
    expect(bandFor(0, t).key).toBe('risk');
  });
});

describe('topRisk', () => {
  it('returns undefined when every signal is ok', () => {
    expect(topRisk(site())).toBeUndefined();
  });

  it('prefers a risk over a review signal even if the review is heavier', () => {
    // guests review (10) vs stale risk (8): risk wins despite lower weight.
    const s = site({ guests: { status: 'review' }, stale: { status: 'risk' } });
    expect(topRisk(s)!.key).toBe('stale');
  });

  it('breaks ties within the same status by weight', () => {
    // everyone risk (20) vs anon risk (18): heavier wins.
    const s = site({ everyone: { status: 'risk' }, anon: { status: 'risk' } });
    expect(topRisk(s)!.key).toBe('everyone');
  });

  it('ignores pending signals', () => {
    const s = site({ everyone: { status: 'risk', pending: true }, guests: { status: 'review' } });
    expect(topRisk(s)!.key).toBe('guests');
  });
});

describe('fixFirst', () => {
  it('returns at most three, risk before review, heavier first', () => {
    const s = site({
      everyone: { status: 'risk' },   // 20
      unlabeled: { status: 'risk' },  // 18
      guests: { status: 'review' },   // 10
      stale: { status: 'review' }     // 8
    });
    const keys = fixFirst(s).map((d) => d.key);
    expect(keys).toEqual(['everyone', 'unlabeled', 'guests']);
  });

  it('skips ok and pending signals', () => {
    const s = site({ everyone: { status: 'risk', pending: true }, inherit: { status: 'review' } });
    const keys = fixFirst(s).map((d) => d.key);
    expect(keys).toEqual(['inherit']);
  });
});

describe('SIGNAL_DEFS', () => {
  it('has the six signals with the expected default weights', () => {
    expect(SIGNAL_DEFS.map((d) => d.key)).toEqual(ALL_KEYS);
    expect(W).toEqual({ everyone: 20, anon: 18, unlabeled: 18, guests: 10, inherit: 10, stale: 8 });
  });

  it('formats values per signal', () => {
    expect(defFor('unlabeled').format(42)).toBe('42%');
    expect(defFor('guests').format(3)).toBe('3 users');
    expect(defFor('everyone').format(2)).toBe('2 locations');
  });
});
