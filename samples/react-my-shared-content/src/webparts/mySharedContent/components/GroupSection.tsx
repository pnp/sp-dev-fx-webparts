import * as React from 'react';
import styles from './MySharedContent.module.scss';
import { ISharedItem, IAudience, SourceKind } from '../models/ISharedItem';
import { OneDriveIcon, SharePointIcon, ChevronGlyph } from './Icons';
import ItemRow from './ItemRow';

export interface IGroupSectionProps {
  source: SourceKind;
  title: string;
  items: ISharedItem[];
  collapsed: boolean;
  onToggle: (source: SourceKind) => void;
  busyPermissionId?: string;
  onRemediate: (item: ISharedItem, audience: IAudience) => void;
}

const GroupSection: React.FC<IGroupSectionProps> = ({ source, title, items, collapsed, onToggle, busyPermissionId, onRemediate }) => {
  const headClass = source === 'onedrive' ? styles.groupHeadOneDrive : styles.groupHeadSharePoint;
  const count = items.length;

  return (
    <div className={styles.group}>
      <button type="button" className={`${styles.groupHead} ${headClass}`} onClick={() => onToggle(source)} aria-expanded={!collapsed}>
        <span className={styles.groupIcon}>{source === 'onedrive' ? <OneDriveIcon size={24} /> : <SharePointIcon size={22} />}</span>
        <span className={styles.groupTitle}>{title}</span>
        <span className={styles.groupCount}>({count})</span>
        <span className={styles.groupSpacer} />
        <span className={styles.groupBadge}>{count} {count === 1 ? 'item' : 'items'}</span>
        <ChevronGlyph size={18} up={!collapsed} className={styles.groupChevron} />
      </button>

      {!collapsed && (
        <div className={styles.groupBody}>
          {items.map((it) => (
            <ItemRow key={`${it.driveId}:${it.id}`} item={it} busyPermissionId={busyPermissionId} onRemediate={onRemediate} />
          ))}
        </div>
      )}
    </div>
  );
};

export default GroupSection;
