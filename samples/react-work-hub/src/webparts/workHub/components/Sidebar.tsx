import * as React from 'react';
import * as strings from 'WorkHubWebPartStrings';
import styles from './WorkHub.module.scss';
import type { INavLink, IShellData } from '../models/IWorkHubData';
import type { IconName } from './Icon';
import { NavItem, type INavItem as IItem } from './NavItem';

export interface ISidebarProps {
  shell: IShellData | undefined;
  webUrl: string;
  pageUrl: string;
  siteTitle: string;
  /** Items that need attention, shown as a badge next to each list. */
  badges: { support: number; invoices: number };
}


const MAX_SITE_LINKS: number = 5;

function iconFor(link: INavLink): IconName {
  const t: string = link.title.toLowerCase();
  if (t.indexOf('home') !== -1) return 'home';
  if (t.indexOf('document') !== -1 || t.indexOf('notebook') !== -1) return 'folder';
  if (t.indexOf('content') !== -1) return 'grid';
  return 'link';
}

export const Sidebar: React.FC<ISidebarProps> = ({ shell, webUrl, pageUrl, siteTitle, badges }) => {
  const mine: IItem[] = [
    { key: 'hub', title: strings.NavOverview, url: pageUrl, icon: 'home', current: true },
    { key: 'timesheet', title: strings.NavTimesheet, url: shell?.listUrls.timesheet, icon: 'clock' },
    { key: 'support', title: strings.NavSupport, url: shell?.listUrls.support, icon: 'lifebuoy', badge: badges.support },
    { key: 'invoices', title: strings.NavInvoices, url: shell?.listUrls.invoices, icon: 'receipt', badge: badges.invoices }
  ];
  const site: IItem[] = (shell?.quickLaunch || []).slice(0, MAX_SITE_LINKS).map((l, i) => ({ key: `ql${i}`, title: l.title, url: l.url, icon: iconFor(l) }));

  return (
    <nav className={styles.sidebar} aria-label={strings.NavLabel}>
      <div className={styles.brand}>
        <span className={styles.dot} aria-hidden="true" />
        <span>
          {strings.AppName}
          <span className={styles.brandSite}>{siteTitle}</span>
        </span>
      </div>

      <p className={styles.navGroup}>{strings.NavGroupMine}</p>
      <ul className={styles.navList}>
        {mine.map((item) => (
          <NavItem key={item.key} item={item} />
        ))}
      </ul>

      {site.length > 0 && (
        <>
          <p className={styles.navGroup}>{strings.NavGroupSite}</p>
          <ul className={styles.navList}>
            {site.map((item) => (
              <NavItem key={item.key} item={item} />
            ))}
          </ul>
        </>
      )}

      <ul className={`${styles.navList} ${styles.navBottom}`}>
        <NavItem item={{ key: 'contents', title: strings.NavSiteContents, url: `${webUrl}/_layouts/15/viewlsts.aspx`, icon: 'grid' }} />
        <NavItem item={{ key: 'edit', title: strings.NavEditPage, url: `${pageUrl}?sharepoint=1`, icon: 'edit' }} />
      </ul>
    </nav>
  );
};
