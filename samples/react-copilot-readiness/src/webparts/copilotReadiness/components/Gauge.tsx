import * as React from 'react';
import { useEffect, useRef, useState } from 'react';
import styles from './CopilotReadiness.module.scss';
import { BandKey } from '../models/IReadiness';

export interface IGaugeProps {
  score: number;
  band: BandKey;
  small?: boolean;
}

const R = 62;
const CIRC = 2 * Math.PI * R;

const S = styles as { [key: string]: string };
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** SVG ring gauge with an animated value arc + count-up number. */
const Gauge: React.FC<IGaugeProps> = ({ score, band, small }) => {
  const [display, setDisplay] = useState(0);
  const valRef = useRef<SVGCircleElement>(null);

  useEffect(() => {
    // animate the arc
    if (valRef.current) {
      valRef.current.style.strokeDasharray = `${CIRC}`;
      valRef.current.style.strokeDashoffset = `${CIRC}`;
      // next frame -> transition to the target
      const id = requestAnimationFrame(() => {
        if (valRef.current) { valRef.current.style.strokeDashoffset = `${CIRC * (1 - score / 100)}`; }
      });
      return () => cancelAnimationFrame(id);
    }
    return undefined;
  }, [score]);

  useEffect(() => {
    // count-up number
    let raf = 0;
    const from = display;
    const start = performance.now();
    const dur = 900;
    const step = (now: number): void => {
      const p = Math.min(1, (now - start) / dur);
      setDisplay(Math.round(from + (score - from) * p));
      if (p < 1) { raf = requestAnimationFrame(step); }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [score]);

  const cls = `${styles.gauge} ${small ? styles.gaugeSm : ''}`;
  return (
    <div className={cls} aria-hidden="true">
      <svg viewBox="0 0 148 148">
        <circle className={styles.track} cx="74" cy="74" r={R} fill="none" strokeWidth="13" />
        <circle
          ref={valRef}
          className={`${styles.val} ${S['band' + cap(band)]}`}
          cx="74" cy="74" r={R} fill="none" strokeWidth="13"
        />
      </svg>
      <div className={styles.gaugeCenter}>
        <span className={styles.gaugeNum}>{display}</span>
        <span className={styles.gaugeDen}>/ 100</span>
      </div>
    </div>
  );
};

export default Gauge;
