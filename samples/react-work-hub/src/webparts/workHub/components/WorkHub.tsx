import * as React from 'react';
import styles from './WorkHub.module.scss';
import type { IWorkHubProps } from './IWorkHubProps';
import type { IListFailure, IShellData, IWorkHubData } from '../models/IWorkHubData';
import { WorkHubLoadError } from '../services/WorkHubService';
import { assignedRequests, needsReview } from '../utils/summarise';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { Footer } from './Footer';
import { LoadingGrid } from './LoadingGrid';
import { ErrorCard } from './ErrorCard';
import { HeroCard } from './HeroCard';
import { SupportCard } from './SupportCard';
import { InvoicesCard } from './InvoicesCard';
import { NeedsCard } from './NeedsCard';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; data: IWorkHubData }
  | { status: 'error'; failures: IListFailure[] };

const WorkHub: React.FC<IWorkHubProps> = (props) => {
  const { service, lists, sourceKey, fullScreen } = props;
  const [state, setState] = React.useState<LoadState>({ status: 'loading' });
  const [shell, setShell] = React.useState<IShellData | undefined>(undefined);
  const today: Date = React.useMemo(() => new Date(), [sourceKey]);

  React.useEffect(() => {
    let cancelled: boolean = false;
    setState({ status: 'loading' });
    service
      .load(lists)
      .then((data) => {
        if (!cancelled) {
          setState({ status: 'ready', data });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const failures: IListFailure[] =
            err instanceof WorkHubLoadError || Array.isArray((err as WorkHubLoadError)?.failures)
              ? (err as WorkHubLoadError).failures
              : [{ listTitle: '—', message: err instanceof Error ? err.message : String(err) }];
          setState({ status: 'error', failures });
        }
      });
    service
      .loadShell(lists)
      .then((s) => {
        if (!cancelled) {
          setShell(s);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [sourceKey]);

  const badges =
    state.status === 'ready'
      ? { support: assignedRequests(state.data.support).length, invoices: state.data.invoices.filter(needsReview).length }
      : { support: 0, invoices: 0 };

  return (
    <div className={`${styles.workHub} ${fullScreen ? styles.fullScreen : styles.inPage}`}>
      <div className={styles.app}>
        <Sidebar shell={shell} webUrl={props.webUrl} pageUrl={props.pageUrl} siteTitle={props.siteTitle} badges={badges} />
        <main className={styles.main}>
          <Header today={today} userName={props.userName} userEmail={props.userEmail} webUrl={props.webUrl} hasPhoto={!!shell?.hasPhoto} />
          {state.status === 'loading' && <LoadingGrid />}
          {state.status === 'error' && <ErrorCard failures={state.failures} />}
          {state.status === 'ready' && (
            <div className={styles.grid}>
              <HeroCard entries={state.data.timesheet} today={today} />
              <SupportCard requests={state.data.support} />
              <InvoicesCard invoices={state.data.invoices} />
              <NeedsCard data={state.data} today={today} />
            </div>
          )}
          <Footer />
        </main>
      </div>
    </div>
  );
};

export default WorkHub;
