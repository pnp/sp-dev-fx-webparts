import * as React from 'react';
import * as strings from 'WorkHubWebPartStrings';
import styles from './WorkHub.module.scss';
import { Icon } from './Icon';

export interface ISearchBoxProps {
  webUrl: string;
}

/** Sends the query to SharePoint search for this site, so results respect the user's permissions. */
export const SearchBox: React.FC<ISearchBoxProps> = ({ webUrl }) => {
  const [query, setQuery] = React.useState<string>('');
  const onSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    const q: string = query.trim();
    if (q !== '') {
      window.location.href = `${webUrl}/_layouts/15/search.aspx/siteall?q=${encodeURIComponent(q)}`;
    }
  };
  return (
    <form className={styles.search} role="search" onSubmit={onSubmit}>
      <Icon name="search" className={styles.searchIcon} />
      <label className={styles.visuallyHidden} htmlFor="work-hub-search">
        {strings.SearchLabel}
      </label>
      <input
        id="work-hub-search"
        type="search"
        value={query}
        placeholder={strings.SearchPlaceholder}
        onChange={(e) => setQuery(e.target.value)}
      />
    </form>
  );
};
