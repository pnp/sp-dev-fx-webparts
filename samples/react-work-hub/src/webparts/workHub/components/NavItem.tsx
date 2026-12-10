import * as React from 'react';
import styles from './WorkHub.module.scss';
import { Icon, type IconName } from './Icon';

export interface INavItem {
  key: string;
  title: string;
  url: string | undefined;
  icon: IconName;
  badge?: number;
  current?: boolean;
}

/** One link of the side menu. Hidden when SharePoint did not return a URL for it. */
export const NavItem: React.FC<{ item: INavItem }> = ({ item }) =>
  item.url ? (
    <li>
      <a className={`${styles.navItem} ${item.current ? styles.navCurrent : ''}`} href={item.url} aria-current={item.current ? 'page' : undefined}>
        <Icon name={item.icon} />
        <span className={styles.navText}>{item.title}</span>
        {item.badge ? <span className={styles.navBadge}>{item.badge}</span> : undefined}
      </a>
    </li>
  ) : null;
