import * as React from 'react';
import styles from './WorkHub.module.scss';

export interface IStatProps {
  value: number;
  label: string;
}

export const Stat: React.FC<IStatProps> = ({ value, label }) => (
  <div className={styles.stat}>
    <strong>{value}</strong>
    {label}
  </div>
);
