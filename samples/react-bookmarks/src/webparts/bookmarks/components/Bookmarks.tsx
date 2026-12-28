import * as React from 'react';
import { useMemo, useState } from 'react';
import { Icon } from '@fluentui/react';
import styles from './Bookmarks.module.scss';
import { IBookmarksProps } from './IBookmarksProps';
import { sanitizeUrl } from '../models/IBookmark';

const LAYOUT_CLASS: Record<string, string | undefined> = {
  list: styles.layoutList,
  grid: styles.layoutGrid,
  compact: styles.layoutCompact
};

function markerIcon(marker: string): string {
  return marker === 'heart' ? 'HeartFill' : 'FavoriteStarFill';
}

interface IEditState {
  id: number | undefined;   // undefined = adding a new bookmark
  label: string;
  url: string;
}

const Bookmarks: React.FC<IBookmarksProps> = (props) => {
  const {
    title, layout, showTitle, frameStyle, columns, accent, marker, showCount,
    phase, items, error, canCreateList, onAdd, onUpdate, onRemove, onReorder, onSetup
  } = props;

  const [edit, setEdit] = useState<IEditState | undefined>(undefined);
  const [busy, setBusy] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [removingId, setRemovingId] = useState<number | undefined>(undefined);
  const [expanded, setExpanded] = useState<boolean>(false);

  const style = useMemo(
    () => ({
      ...frameStyle,
      ['--accent' as string]: accent,
      ['--marker-color' as string]: marker === 'heart' ? '#e3415b' : '#f5b301',
      ['--cols' as string]: String(Math.max(2, Math.min(6, columns || 3)))
    } as React.CSSProperties),
    [accent, frameStyle, columns, marker]
  );
  const layoutClass = LAYOUT_CLASS[layout] || styles.layoutList;
  const mk = markerIcon(marker);

  const openAdd = (): void => { setFormError(undefined); setEdit({ id: undefined, label: '', url: '' }); };
  const openEdit = (id: number, label: string, url: string): void => {
    setFormError(undefined); setEdit({ id, label, url });
  };
  const closeForm = (): void => { setEdit(undefined); setFormError(undefined); };

  const save = async (): Promise<void> => {
    if (!edit) { return; }
    const label = edit.label.trim();
    const url = sanitizeUrl(edit.url);
    if (!label) { setFormError('Give the bookmark a name.'); return; }
    if (!url) { setFormError('Enter a valid web address (for example https://contoso.com).'); return; }
    setBusy(true); setFormError(undefined);
    try {
      if (edit.id === undefined) { await onAdd(label, url); }
      else { await onUpdate(edit.id, label, url); }
      setEdit(undefined);
    } catch {
      setFormError('Could not save. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: number): Promise<void> => {
    setRemovingId(id);
    try { await onRemove(id); }
    catch { /* a failed delete just leaves the item in place */ }
    finally { setRemovingId(undefined); }
  };

  // ---- setup / loading / error states ---------------------------------------
  if (phase === 'loading') {
    return (
      <section className={`${styles.bookmarks} ${layoutClass}`} style={style}>
        {showTitle && <h2 className={styles.heading}>{title || 'Bookmarks'}</h2>}
        <p className={styles.muted}>Loading your bookmarks...</p>
      </section>
    );
  }

  if (phase === 'needsSetup') {
    return (
      <section className={`${styles.bookmarks} ${layoutClass}`} style={style}>
        {showTitle && <h2 className={styles.heading}>{title || 'Bookmarks'}</h2>}
        <div className={styles.setup}>
          <Icon iconName={mk} className={styles.setupIcon} aria-hidden="true" />
          <p className={styles.muted}>
            {canCreateList
              ? 'A one-time setup creates the bookmarks list on this site. Only you see your own bookmarks.'
              : 'The bookmarks list has not been set up on this site yet. Ask a site owner to add it, or to grant you Contribute rights on this site.'}
          </p>
          {canCreateList && (
            <button type="button" className={styles.primaryBtn} disabled={busy} onClick={() => {
              setBusy(true);
              onSetup().then(() => setBusy(false)).catch(() => setBusy(false));
            }}>
              {busy ? 'Setting up...' : 'Set up bookmarks'}
            </button>
          )}
        </div>
      </section>
    );
  }

  if (phase === 'error') {
    return (
      <section className={`${styles.bookmarks} ${layoutClass}`} style={style}>
        {showTitle && <h2 className={styles.heading}>{title || 'Bookmarks'}</h2>}
        <p className={styles.error}>{error || 'Something went wrong loading your bookmarks.'}</p>
      </section>
    );
  }

  // ---- ready ----------------------------------------------------------------
  const form = edit && (
    <div className={styles.form} role="group" aria-label={edit.id === undefined ? 'Add bookmark' : 'Edit bookmark'}>
      <input
        className={styles.input}
        type="text"
        aria-label="Bookmark name"
        placeholder="Name (for example Payroll portal)"
        value={edit.label}
        maxLength={255}
        disabled={busy}
        onChange={(e) => setEdit({ ...edit, label: e.target.value })}
      />
      <input
        className={styles.input}
        type="text"
        aria-label="Bookmark web address"
        placeholder="https://..."
        value={edit.url}
        maxLength={2000}
        disabled={busy}
        onChange={(e) => setEdit({ ...edit, url: e.target.value })}
        onKeyDown={(e) => { if (e.key === 'Enter') { save().catch(() => undefined); } }}
      />
      {formError && <p className={styles.formError}>{formError}</p>}
      <div className={styles.formActions}>
        <button type="button" className={styles.primaryBtn} disabled={busy} onClick={() => { save().catch(() => undefined); }}>
          {busy ? 'Saving...' : (edit.id === undefined ? 'Add' : 'Save')}
        </button>
        <button type="button" className={styles.ghostBtn} disabled={busy} onClick={closeForm}>Cancel</button>
      </div>
    </div>
  );

  return (
    <section className={`${styles.bookmarks} ${layoutClass}`} style={style}>
      <div className={styles.toolbar}>
        {showTitle && <h2 className={styles.heading}>{title || 'Bookmarks'}</h2>}
        {!edit && (
          <button type="button" className={styles.addBtn} onClick={openAdd} aria-label="Add bookmark" title="Add bookmark">
            <Icon iconName="Add" aria-hidden="true" />
          </button>
        )}
      </div>

      {edit && edit.id === undefined && form}

      {items.length === 0 && !edit && (
        <div className={styles.empty}>
          <Icon iconName={mk} className={styles.emptyIcon} aria-hidden="true" />
          <p className={styles.muted}>No bookmarks yet. Add your first one.</p>
        </div>
      )}

      {items.length > 0 && (() => {
        const limit = Math.max(1, showCount || 10);
        const hasMore = items.length > limit;
        const visible = expanded ? items : items.slice(0, limit);
        return (
        <>
        <ul className={styles.grid}>
          {visible.map((b, i) => {
            const isEditing = edit && edit.id === b.id;
            if (isEditing) {
              return <li key={b.id} className={styles.cell}>{form}</li>;
            }
            const canUp = i > 0;
            const canDown = i < items.length - 1;
            return (
              <li key={b.id} className={`${styles.cell} ${removingId === b.id ? styles.removing : ''}`}>
                <button
                  type="button"
                  className={styles.marker}
                  title="Remove bookmark"
                  aria-label={`Remove ${b.label}`}
                  disabled={removingId === b.id}
                  onClick={() => { remove(b.id).catch(() => undefined); }}
                >
                  <Icon iconName={mk} aria-hidden="true" />
                </button>
                <a className={styles.labelLink} href={b.url || '#'} target="_blank" rel="noreferrer" title={b.url}>
                  {b.label}
                </a>
                <span className={styles.actions}>
                  <button
                    type="button"
                    className={styles.moveBtn}
                    title="Move up"
                    aria-label={`Move ${b.label} up`}
                    disabled={!canUp}
                    onClick={() => { onReorder(b.id, 'up').catch(() => undefined); }}
                  >
                    <Icon iconName="ChevronUp" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={styles.moveBtn}
                    title="Move down"
                    aria-label={`Move ${b.label} down`}
                    disabled={!canDown}
                    onClick={() => { onReorder(b.id, 'down').catch(() => undefined); }}
                  >
                    <Icon iconName="ChevronDown" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={styles.editBtn}
                    title="Edit bookmark"
                    aria-label={`Edit ${b.label}`}
                    onClick={() => openEdit(b.id, b.label, b.url)}
                  >
                    <Icon iconName="Edit" aria-hidden="true" />
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
        {hasMore && (
          <button type="button" className={styles.moreBtn} onClick={() => setExpanded(!expanded)}>
            {expanded ? 'Show less' : `Show ${items.length - limit} more`}
          </button>
        )}
        </>
        );
      })()}
    </section>
  );
};

export default Bookmarks;
