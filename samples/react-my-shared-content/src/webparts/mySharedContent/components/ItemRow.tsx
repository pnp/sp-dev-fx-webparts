import * as React from 'react';
import styles from './MySharedContent.module.scss';
import { ISharedItem, IAudience, AudienceKind } from '../models/ISharedItem';
import { fileIconFor, ShieldIcon, LinkGlyph, PeopleGlyph, PersonExternalGlyph } from './Icons';

export interface IItemRowProps {
  item: ISharedItem;
  busyPermissionId?: string;
  onRemediate: (item: ISharedItem, audience: IAudience) => void;
}

const pillClassFor = (kind: AudienceKind): string => {
  switch (kind) {
    case 'anyoneLink': return styles.pillHigh;
    case 'companyLink':
    case 'companyGroup': return styles.pillMed;
    case 'externalLink':
    case 'externalUser': return styles.pillExt;
    default: return styles.pillLow;
  }
};

const stripeClassFor = (risk: string): string =>
  risk === 'high' ? styles.stripeHigh : risk === 'medium' ? styles.stripeMed : styles.stripeLow;

const audienceIcon = (kind: AudienceKind): React.ReactElement => {
  switch (kind) {
    case 'anyoneLink':
    case 'companyLink': return <LinkGlyph size={13} />;
    case 'companyGroup': return <PeopleGlyph size={13} />;
    default: return <PersonExternalGlyph size={13} />;
  }
};

const ItemRow: React.FC<IItemRowProps> = ({ item, busyPermissionId, onRemediate }) => {
  const removable = item.audiences.filter((a) => a.permissionId);
  const hasManaged = item.audiences.some((a) => a.managed);

  return (
    <div className={styles.row}>
      <span className={`${styles.stripe} ${stripeClassFor(item.risk)}`} aria-hidden="true" />
      <span className={styles.fileIcon}>{fileIconFor(item.name, item.kind, 30)}</span>

      <div className={styles.rowMain}>
        <a className={styles.rowName} href={item.webUrl} target="_blank" rel="noreferrer" title={item.name}>{item.name}</a>
        {item.source === 'sharepoint' && <span className={styles.rowLoc} title={item.location}>{item.location}</span>}
        <div className={styles.pillWrap}>
          {item.audiences.map((a) => (
            <span className={`${styles.pill} ${pillClassFor(a.kind)}`} key={a.permissionId || a.label}>
              {audienceIcon(a.kind)}
              <span>{a.label}</span>
            </span>
          ))}
        </div>
      </div>

      <div className={styles.rowActions}>
        <div className={styles.stopStack}>
          {removable.map((a) => (
            <button
              type="button"
              className={styles.stopBtn}
              key={a.permissionId}
              disabled={busyPermissionId === a.permissionId}
              onClick={() => onRemediate(item, a)}
              title={removable.length > 1 ? `Stop sharing: ${a.label}` : 'Stop sharing'}
            >
              <ShieldIcon size={15} color="#0f6cbd" />
              <span>{busyPermissionId === a.permissionId ? 'Removing...' : 'Stop sharing'}</span>
            </button>
          ))}
        </div>
        {removable.length === 0 && hasManaged && (
          <span className={styles.managedHint} title="This access comes from the site's permissions. Tidy it at the site level or with the admin CopilotGovernance tooling.">Managed at the site level</span>
        )}
      </div>
    </div>
  );
};

export default ItemRow;
