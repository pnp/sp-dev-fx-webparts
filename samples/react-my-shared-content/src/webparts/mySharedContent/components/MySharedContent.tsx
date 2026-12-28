import * as React from 'react';
import styles from './MySharedContent.module.scss';
import { IMySharedContentProps } from './IMySharedContentProps';
import { ISharedItem, IAudience, IExposureSummary, SourceKind } from '../models/ISharedItem';
import { ShieldIcon, LinkGlyph, PeopleGlyph, PersonExternalGlyph, InfoGlyph } from './Icons';
import GroupSection from './GroupSection';

const summarise = (items: ISharedItem[]): IExposureSummary => {
  let anyone = 0, company = 0, external = 0;
  items.forEach((it) => {
    if (it.audiences.some((a) => a.kind === 'anyoneLink')) { anyone++; }
    if (it.audiences.some((a) => a.kind === 'companyLink' || a.kind === 'companyGroup')) { company++; }
    // Count "with external people" only for explicit external grants; an anyone-link is
    // already represented by its own chip, so it should not also inflate this one.
    if (it.audiences.some((a) => a.external && a.kind !== 'anyoneLink')) { external++; }
  });
  return { total: items.length, anyone, company, external };
};

const insightFor = (s: IExposureSummary): string => {
  if (s.total === 0) { return ''; }
  if (s.anyone > 0) { return `${s.anyone} ${s.anyone === 1 ? 'item is' : 'items are'} reachable by anyone with the link. Those are the first to tighten before Copilot.`; }
  if (s.external > 0) { return `Most of your exposure is sharing with external people (${s.external} ${s.external === 1 ? 'item' : 'items'}). Check each one is still needed.`; }
  return `Your exposure is company-wide sharing (${s.company} ${s.company === 1 ? 'item' : 'items'}). Narrow these to the people who need them.`;
};

// Only allow http(s) targets for the editable tenant-tool link, so a mistaken or hostile
// value (e.g. a javascript: URL) can never be rendered as a clickable href.
const safeHttpUrl = (url: string): string => {
  const u = (url || '').trim();
  return /^https?:\/\//i.test(u) ? u : '';
};

const SOURCE_ORDER: SourceKind[] = ['onedrive', 'sharepoint'];
const SOURCE_LABEL: Record<SourceKind, string> = { onedrive: 'OneDrive', sharepoint: 'SharePoint' };

const MySharedContent: React.FC<IMySharedContentProps> = (props) => {
  const { title, showTitle, frameStyle, service, scope, includeSharePoint, externalOnly, maxItems, showInsight, showTenantTool, tenantToolLabel, tenantToolUrl } = props;

  const [items, setItems] = React.useState<ISharedItem[]>([]);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string>('');
  const [busyId, setBusyId] = React.useState<string>('');
  const [collapsed, setCollapsed] = React.useState<Record<string, boolean>>({});

  const load = React.useCallback(async (): Promise<void> => {
    setLoading(true); setError('');
    try {
      if (!service) {
        setItems([]);
      } else {
        setItems(await service.getSharedItems(scope, externalOnly, maxItems, includeSharePoint));
      }
    } catch {
      setError('Could not read your sharing. Your admin may not have approved the Graph permissions yet.');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [service, scope, includeSharePoint, externalOnly, maxItems]);

  React.useEffect(() => { load().catch(() => { /* handled in load */ }); }, [load]);

  const onRemediate = React.useCallback(async (item: ISharedItem, audience: IAudience): Promise<void> => {
    if (!audience.permissionId) { return; }
    setBusyId(audience.permissionId);
    try {
      if (service) { await service.removeAudience(item.driveId, item.id, audience.permissionId); }
      setItems((prev) => prev
        .map((it) => (it.driveId === item.driveId && it.id === item.id) ? { ...it, audiences: it.audiences.filter((a) => a.permissionId !== audience.permissionId) } : it)
        .filter((it) => it.audiences.length > 0));
    } catch {
      setError('That share could not be removed. You may not have rights to change it.');
    } finally {
      setBusyId('');
    }
  }, [service]);

  const summary = React.useMemo(() => summarise(items), [items]);
  const insight = React.useMemo(() => insightFor(summary), [summary]);

  const groups = React.useMemo(() => {
    return SOURCE_ORDER
      .map((src) => ({ source: src, items: items.filter((it) => it.source === src) }))
      .filter((g) => g.items.length > 0);
  }, [items]);

  const toggleGroup = (src: SourceKind): void => setCollapsed((prev) => ({ ...prev, [src]: !prev[src] }));
  const setAll = (value: boolean): void => {
    const next: Record<string, boolean> = {};
    groups.forEach((g) => { next[g.source] = value; });
    setCollapsed(next);
  };

  return (
    <section className={styles.mySharedContent} style={frameStyle}>
      {/* Gradient header */}
      <div className={styles.hero}>
        <span className={styles.heroShield}><ShieldIcon size={44} color="#1a4fb4" /></span>
        <div className={styles.heroText}>
          {showTitle && <h2 className={styles.heroTitle}>{title}</h2>}
          <div className={styles.heroSub}>Review and tighten broadly shared items before Copilot</div>
        </div>
        <span className={styles.brandChip}><ShieldIcon size={18} color="#5b5fc7" /> CopilotGovernance</span>
      </div>

      {loading && <div className={styles.muted}>Checking what you have shared...</div>}
      {!loading && error && <div className={styles.error}>{error}</div>}

      {!loading && !error && (
        <>
          {/* Exposure summary */}
          <div className={`${styles.summary} ${summary.total === 0 ? styles.summaryClean : ''}`}>
            <span className={styles.bigNumber}>{summary.total}</span>
            <span className={styles.summaryLabel}>{summary.total === 1 ? 'item shared broadly' : 'items shared broadly'}</span>
            {summary.total > 0 && (
              <>
                <span className={styles.summaryDivider} />
                <span className={styles.summaryChips}>
                  {summary.anyone > 0 && <span className={`${styles.chip} ${styles.chipHigh}`}><LinkGlyph size={14} /> {summary.anyone} Anyone with the link</span>}
                  {summary.company > 0 && <span className={`${styles.chip} ${styles.chipMed}`}><PeopleGlyph size={14} /> {summary.company} Company-wide</span>}
                  {summary.external > 0 && <span className={`${styles.chip} ${styles.chipExt}`}><PersonExternalGlyph size={14} /> {summary.external} With external people</span>}
                </span>
              </>
            )}
          </div>

          {showInsight && insight && (
            <div className={styles.insight}><InfoGlyph size={16} className={styles.insightIcon} /><span>{insight}</span></div>
          )}

          {groups.length === 0 && (
            <div className={styles.empty}>
              Nothing here. Nothing is shared broadly{externalOnly ? ' with external people' : ''}, which is exactly what you want before turning on Copilot.
            </div>
          )}

          {groups.length > 0 && (
            <>
              <div className={styles.controls}>
                <button type="button" className={styles.controlBtn} onClick={() => setAll(false)}>Expand all</button>
                <button type="button" className={styles.controlBtn} onClick={() => setAll(true)}>Collapse all</button>
              </div>

              {groups.map((g) => (
                <GroupSection
                  key={g.source}
                  source={g.source}
                  title={SOURCE_LABEL[g.source]}
                  items={g.items}
                  collapsed={!!collapsed[g.source]}
                  onToggle={toggleGroup}
                  busyPermissionId={busyId}
                  onRemediate={onRemediate}
                />
              ))}
            </>
          )}

          <div className={styles.footer}>
            <InfoGlyph size={14} className={styles.footerIcon} />
            {showTenantTool && safeHttpUrl(tenantToolUrl) ? (
              <span>
                Part of the CopilotGovernance toolkit. Need the whole tenant, not just you? Admins can scan every user with{' '}
                <a className={styles.footerLink} href={safeHttpUrl(tenantToolUrl)} target="_blank" rel="noreferrer">{tenantToolLabel || 'User Access Explorer'} &#8599;</a>.
              </span>
            ) : (
              <span>Part of the CopilotGovernance toolkit. The admin, tenant-wide view lives in the CopilotGovernance PowerShell module.</span>
            )}
          </div>
        </>
      )}
    </section>
  );
};

export default MySharedContent;
