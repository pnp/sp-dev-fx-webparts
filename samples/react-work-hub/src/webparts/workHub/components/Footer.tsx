import * as React from 'react';
import * as strings from 'WorkHubWebPartStrings';
import styles from './WorkHub.module.scss';

export const Footer: React.FC = () => (
  <footer className={styles.foot}>
    <span>
      <span className={styles.footDot} aria-hidden="true">●</span>
      {strings.FooterLeft}
    </span>
    <span>{strings.FooterRight}</span>
  </footer>
);
