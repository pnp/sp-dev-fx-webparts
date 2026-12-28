import * as React from 'react';
import * as strings from 'WorkHubWebPartStrings';
import styles from './WorkHub.module.scss';

export const LoadingGrid: React.FC = () => (
  <div className={styles.grid} aria-busy="true">
    <span className={styles.visuallyHidden} role="status">{strings.LoadingLabel}</span>
    <div className={`${styles.card} ${styles.hero} ${styles.skeleton}`} aria-hidden="true">
      <div className={styles.skelLine} style={{ width: '40%' }} />
      <div className={styles.skelBig} />
      <div className={styles.skelLine} style={{ width: '70%' }} />
      <div className={styles.skelLine} />
      <div className={styles.skelLine} style={{ width: '80%' }} />
    </div>
    {[0, 1].map((i) => (
      <div key={i} className={`${styles.card} ${styles.skeleton}`} aria-hidden="true">
        <div className={styles.skelLine} style={{ width: '45%' }} />
        <div className={styles.skelLine} style={{ width: '30%', height: 34 }} />
        <div className={styles.skelLine} />
        <div className={styles.skelLine} />
        <div className={styles.skelLine} />
      </div>
    ))}
    <div className={`${styles.card} ${styles.wide} ${styles.skeleton}`} aria-hidden="true">
      <div className={styles.skelLine} style={{ width: '25%' }} />
      <div className={styles.skelLine} style={{ width: '40%', height: 22 }} />
      <div className={styles.skelLine} />
      <div className={styles.skelLine} />
      <div className={styles.skelLine} />
    </div>
  </div>
);
