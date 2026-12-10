import * as React from 'react';
import * as strings from 'WorkHubWebPartStrings';
import styles from './WorkHub.module.scss';
import type { ISupportRequest } from '../models/IWorkHubData';
import { isAutoResolved, recentSupport, supportTone } from '../utils/summarise';
import { fill, formatDayMonth } from '../utils/format';
import { Stat } from './Stat';
import { StatusTag } from './StatusTag';

export interface ISupportCardProps {
  requests: ISupportRequest[];
}

function tagLabel(r: ISupportRequest): string {
  return supportTone(r.status) === 'warn' && r.dueBy
    ? fill(strings.TagWithDate, r.status, formatDayMonth(r.dueBy, strings.DateLocale))
    : r.status;
}

export const SupportCard: React.FC<ISupportCardProps> = ({ requests }) => (
  <section className={styles.card} aria-label={strings.SupportKicker}>
    <h2 className={styles.kicker}>{strings.SupportKicker}</h2>
    {requests.length === 0 ? (
      <p className={styles.message}>{strings.SupportEmpty}</p>
    ) : (
      <>
        <div className={styles.stats}>
          <Stat value={requests.length} label={strings.SupportTotal} />
          <Stat value={requests.filter(isAutoResolved).length} label={strings.SupportAutoResolved} />
        </div>
        <ul className={styles.rows}>
          {recentSupport(requests, 3).map((r) => (
            <li className={styles.row} key={r.id}>
              <span>{r.title}</span>
              <StatusTag tone={supportTone(r.status)} label={tagLabel(r)} />
            </li>
          ))}
        </ul>
      </>
    )}
  </section>
);
