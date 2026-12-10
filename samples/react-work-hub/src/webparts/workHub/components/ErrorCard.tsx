import * as React from 'react';
import * as strings from 'WorkHubWebPartStrings';
import styles from './WorkHub.module.scss';
import type { IListFailure } from '../models/IWorkHubData';
import { fill } from '../utils/format';

export interface IErrorCardProps {
  failures: IListFailure[];
}

export const ErrorCard: React.FC<IErrorCardProps> = ({ failures }) => (
  <div className={styles.grid}>
    <section className={`${styles.card} ${styles.errorCard}`} role="alert">
      <h2 className={styles.kicker}>{strings.AppName}</h2>
      <p className={styles.title}>{strings.ErrorTitle}</p>
      <ul className={styles.errorList}>
        {failures.map((f) => (
          <li key={f.listTitle}>{fill(strings.ErrorListLine, f.listTitle, f.message)}</li>
        ))}
      </ul>
      <p className={styles.message}>{strings.ErrorHint}</p>
    </section>
  </div>
);
