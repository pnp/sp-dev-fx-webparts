import * as React from 'react';
import * as strings from 'WorkHubWebPartStrings';
import styles from './WorkHub.module.scss';
import type { ITimesheetEntry } from '../models/IWorkHubData';
import { dayKey, summariseLatestDay, type IDaySummary } from '../utils/summarise';
import { fill, formatDay, formatNumber } from '../utils/format';

export interface IHeroCardProps {
  entries: ITimesheetEntry[];
  today: Date;
}

export const HeroCard: React.FC<IHeroCardProps> = ({ entries, today }) => {
  const day: IDaySummary | undefined = summariseLatestDay(entries);
  const locale: string = strings.DateLocale;

  if (!day) {
    return (
      <section className={`${styles.card} ${styles.hero}`} aria-label={strings.HeroKicker}>
        <h2 className={styles.kicker}>{strings.HeroKicker}</h2>
        <p className={styles.message}>{strings.HeroEmpty}</p>
      </section>
    );
  }

  const isToday: boolean = dayKey(day.date) === dayKey(today);
  const context: string = isToday
    ? fill(strings.HeroContextToday, day.projects.length)
    : fill(strings.HeroContextOnDay, formatDay(day.date, locale), day.projects.length);
  const max: number = Math.max(...day.projects.map((p) => p.hours), 0);

  return (
    <section className={`${styles.card} ${styles.hero}`} aria-label={strings.HeroKicker}>
      <h2 className={styles.kicker}>{strings.HeroKicker}</h2>
      <div className={styles.big}>
        {formatNumber(day.total, 1, locale)}
        {strings.HoursSuffix}
      </div>
      <p className={styles.heroContext}>{context}</p>
      <ul className={styles.bars} aria-label={strings.HeroBarsLabel}>
        {day.projects.map((p) => (
          <li className={styles.bar} key={p.name}>
            <span className={styles.barName}>{p.name}</span>
            <div className={styles.track} aria-hidden="true">
              <div className={styles.fill} style={{ width: `${max > 0 ? Math.round((p.hours / max) * 100) : 0}%` }} />
            </div>
            <span>{formatNumber(p.hours, 1, locale)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
};
