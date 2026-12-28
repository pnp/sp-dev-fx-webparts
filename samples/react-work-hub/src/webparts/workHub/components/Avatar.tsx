import * as React from 'react';
import styles from './WorkHub.module.scss';

export interface IAvatarProps {
  name: string;
  email: string;
  webUrl: string;
  hasPhoto: boolean;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter((p) => p !== '')
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');
}

/** The signed-in user's SharePoint profile photo, or the user's initials when there is no photo. */
export const Avatar: React.FC<IAvatarProps> = ({ name, email, webUrl, hasPhoto }) => {
  const [failed, setFailed] = React.useState<boolean>(false);
  const src: string = `${webUrl}/_layouts/15/userphoto.aspx?size=M&accountname=${encodeURIComponent(email)}`;
  return (
    <span className={styles.avatar} title={name}>
      <span aria-hidden="true">{initials(name)}</span>
      {hasPhoto && !failed && email !== '' && <img src={src} alt={name} onError={() => setFailed(true)} />}
    </span>
  );
};
