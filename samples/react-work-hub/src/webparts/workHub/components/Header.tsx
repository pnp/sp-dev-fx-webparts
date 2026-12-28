import * as React from 'react';
import * as strings from 'WorkHubWebPartStrings';
import styles from './WorkHub.module.scss';
import { fill, formatDay } from '../utils/format';
import { SearchBox } from './SearchBox';
import { Avatar } from './Avatar';

export interface IHeaderProps {
  today: Date;
  userName: string;
  userEmail: string;
  webUrl: string;
  hasPhoto: boolean;
}

function greeting(today: Date): string {
  const h: number = today.getHours();
  return h < 12 ? strings.GreetingMorning : h < 18 ? strings.GreetingAfternoon : strings.GreetingEvening;
}

export const Header: React.FC<IHeaderProps> = ({ today, userName, userEmail, webUrl, hasPhoto }) => {
  const firstName: string = userName.split(/\s+/)[0] || userName;
  return (
    <header className={styles.top}>
      <h1 className={styles.greeting}>{fill(greeting(today), firstName)}</h1>
      <div className={styles.topRight}>
        <SearchBox webUrl={webUrl} />
        <div className={styles.pill}>{fill(strings.LivePill, formatDay(today, strings.DateLocale))}</div>
        <Avatar name={userName} email={userEmail} webUrl={webUrl} hasPhoto={hasPhoto} />
      </div>
    </header>
  );
};
