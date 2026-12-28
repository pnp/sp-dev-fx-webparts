import * as React from 'react';
import * as strings from 'WorkHubWebPartStrings';
import styles from './WorkHub.module.scss';
import type { IWorkHubData, TagTone } from '../models/IWorkHubData';
import { assignedRequests, dayKey, needsReview, summariseLatestDay } from '../utils/summarise';
import { fill, formatDay, formatDayRange } from '../utils/format';
import { StatusTag } from './StatusTag';

export interface INeedsCardProps {
  data: IWorkHubData;
  today: Date;
}

interface INeed {
  key: string;
  text: string;
  tone: TagTone;
  tag: string;
}

function countWord(n: number): string {
  const words: string[] = strings.NumberWords.split(',');
  return n < words.length ? words[n] : String(n);
}

/** Up to three lines, in order: invoices to review, assigned support requests, timesheet. */
function buildNeeds(data: IWorkHubData, today: Date): INeed[] {
  const locale: string = strings.DateLocale;
  const needs: INeed[] = [];

  const toReview = data.invoices.filter(needsReview);
  if (toReview.length > 0) {
    const ids: string = toReview.map((i) => i.title).join(', ');
    needs.push({
      key: 'invoices',
      text: toReview.length === 1 ? fill(strings.NeedsInvoiceOne, ids) : fill(strings.NeedsInvoiceMany, countWord(toReview.length), ids),
      tone: 'red',
      tag: strings.TagToday
    });
  }

  const assigned = assignedRequests(data.support);
  if (assigned.length > 0) {
    const owners: string[] = assigned.map((r) => r.owner).filter((o, i, all) => o !== '' && all.indexOf(o) === i);
    const owner: string = owners.length === 1 ? owners[0] : strings.NeedsSupportDefaultOwner;
    const dues: Date[] = assigned.map((r) => r.dueBy).filter((d): d is Date => d !== undefined);
    const overdue: boolean = dues.length > 0 && dues.every((d) => dayKey(d) < dayKey(today));
    const range: string = formatDayRange(dues, locale);
    needs.push({
      key: 'support',
      text: assigned.length === 1 ? fill(strings.NeedsSupportOne, owner) : fill(strings.NeedsSupportMany, countWord(assigned.length), owner),
      tone: 'warn',
      tag: range === '' ? assigned[0].status : fill(overdue ? strings.TagOverdue : strings.TagDue, range)
    });
  }

  const day = summariseLatestDay(data.timesheet);
  if (!day || day.total <= 0) {
    needs.push({ key: 'timesheet', text: strings.NeedsTimesheetNone, tone: 'warn', tag: strings.TagToDo });
  } else {
    const isToday: boolean = dayKey(day.date) === dayKey(today);
    needs.push({
      key: 'timesheet',
      text: isToday ? strings.NeedsTimesheetToday : fill(strings.NeedsTimesheetOnDay, formatDay(day.date, locale)),
      tone: 'ok',
      tag: strings.TagDone
    });
  }

  return needs.slice(0, 3);
}

export const NeedsCard: React.FC<INeedsCardProps> = ({ data, today }) => {
  const needs: INeed[] = buildNeeds(data, today);
  const title: string =
    needs.length === 0 ? strings.NeedsTitleNone : needs.length === 1 ? strings.NeedsTitleOne : fill(strings.NeedsTitleMany, countWord(needs.length));

  return (
    <section className={`${styles.card} ${styles.wide}`} aria-label={strings.NeedsKicker}>
      <h2 className={styles.kicker}>{strings.NeedsKicker}</h2>
      <p className={styles.title}>{title}</p>
      <ol className={styles.rows}>
        {needs.map((n, i) => (
          <li className={styles.row} key={n.key}>
            <span>{fill(strings.NeedsItem, i + 1, n.text)}</span>
            <StatusTag tone={n.tone} label={n.tag} />
          </li>
        ))}
      </ol>
    </section>
  );
};
