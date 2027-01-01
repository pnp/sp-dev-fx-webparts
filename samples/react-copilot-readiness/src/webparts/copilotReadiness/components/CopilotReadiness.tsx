import * as React from 'react';
import { useEffect, useState } from 'react';
import styles from './CopilotReadiness.module.scss';
import { ICopilotReadinessProps } from './ICopilotReadinessProps';
import { ISiteReadiness, ITenantReadiness } from '../models/IReadiness';
import SiteDetail from './SiteDetail';
import TenantRollup from './TenantRollup';

type Scope = 'site' | 'tenant';

const CopilotReadiness: React.FC<ICopilotReadinessProps> = (props) => {
  const [scope, setScope] = useState<Scope>(props.scope);
  const [home, setHome] = useState<ISiteReadiness | undefined>();
  const [tenant, setTenant] = useState<ITenantReadiness | undefined>();
  const [drill, setDrill] = useState<ISiteReadiness | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | undefined>();

  // keep local scope in sync with the property-pane value
  useEffect(() => { setScope(props.scope); }, [props.scope]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(undefined);
    setDrill(undefined);

    const service = props.resolveService(scope);
    const load: Promise<void> = scope === 'tenant'
      ? service.getTenantReadiness().then((t) => { if (active) { setTenant(t); } })
      : service.getSiteReadiness().then((s) => { if (active) { setHome(s); } });

    load
      .catch((e: unknown) => {
        if (active) { setError(e instanceof Error ? e.message : 'Failed to load readiness data.'); }
      })
      .then(() => { if (active) { setLoading(false); } })
      .catch(() => { if (active) { setLoading(false); } });

    return () => { active = false; };
  }, [scope, props.resolveService, props.reloadKey]);

  return (
    <section className={styles.copilotReadiness} style={props.themeStyle}>
      <div className={styles.top}>
        <div>
          <p className={styles.eyebrow}>Copilot governance</p>
          <h2 className={styles.title}>Copilot Readiness</h2>
        </div>
        <div className={styles.seg} role="group" aria-label="Scope">
          <button aria-pressed={scope === 'site'} onClick={() => setScope('site')}>This site</button>
          <button aria-pressed={scope === 'tenant'} onClick={() => setScope('tenant')}>Tenant</button>
        </div>
      </div>

      {loading && <p className={styles.muted}>Scanning&hellip;</p>}
      {!loading && error && <p className={styles.error}>{error}</p>}

      {!loading && !error && scope === 'site' && home &&
        <SiteDetail site={home} weights={props.weights} thresholds={props.thresholds} live />}

      {!loading && !error && scope === 'tenant' && tenant && !drill &&
        <TenantRollup tenant={tenant} weights={props.weights} thresholds={props.thresholds} onSelect={setDrill} />}

      {!loading && !error && scope === 'tenant' && drill &&
        <SiteDetail site={drill} weights={props.weights} thresholds={props.thresholds} onBack={() => setDrill(undefined)} />}
    </section>
  );
};

export default CopilotReadiness;
