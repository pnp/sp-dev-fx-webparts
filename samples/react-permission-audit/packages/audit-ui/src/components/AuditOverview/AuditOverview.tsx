import * as React from "react";
import { useAtom, useSetAtom } from "jotai";
import {
  Badge,
  Button,
  Caption1,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  MessageBarTitle,
  Skeleton,
  SkeletonItem,
  Subtitle2,
  Text,
} from "@fluentui/react-components";
import {
  AppGeneric20Regular,
  AppGeneric24Regular,
  ArrowClockwise20Regular,
  ChevronRight20Regular,
  Flash20Regular,
  Flash24Regular,
  FullScreenMaximize20Regular,
  Key20Regular,
  Key24Regular,
  LockClosed16Regular,
  ShieldKeyhole24Regular,
} from "@fluentui/react-icons";
import * as strings from "AuditUiStrings";
import {
  EMPTY_FILTERS,
  runAuditQuery,
  type IAuditQueryResult,
} from "@spfx-permission-audit/audit-core";
import type {
  IAppPackage,
  IAuditSnapshot,
  IFunctionAppRow,
  IPermissionRow,
} from "../../models/Audit";
import type { AuditView } from "../../models/State";
import type {
  IAuditOverviewProps,
  IAuditOverviewSkeletonProps,
  IOverviewDetailsCardProps,
  IOverviewHeaderProps,
  IOverviewMatch,
} from "../../models/Components";
import {
  permissionFiltersAtom,
  requestedAppAtom,
  requestedFunctionAppAtom,
  requestedPermissionAtom,
  viewAtom,
} from "../../atoms/auditState";
import { logError } from "../../hooks/useLogging";
import { useAuditOverviewStyles } from "../../styles/useAuditOverviewStyles";
import { useDrawerStyles } from "../../styles/useDrawerStyles";
import { SummaryCards } from "../SummaryCards/SummaryCards";
import { areaCards, permissionCards } from "../SummaryCards/cardDefinitions";
import {
  ClassificationBadge,
  FunctionStatusBadge,
  RiskBadge,
} from "../StatusBadges/StatusBadges";
import {
  AppStateBadges,
  PermissionDetails,
} from "../PermissionDrawer/PermissionDrawer";
import { ApplicationDetails } from "../ApplicationDrawer/ApplicationDrawer";
import { FunctionAppDetails } from "../FunctionAppDrawer/FunctionAppDrawer";

const MATCH_LIMIT = 5;

function OverviewHeader({ caption }: IOverviewHeaderProps): React.ReactElement {
  const styles = useAuditOverviewStyles();
  return (
    <header className={styles.header}>
      <div className={styles.mark} aria-hidden="true">
        <ShieldKeyhole24Regular />
      </div>
      <div className={styles.headerText}>
        <Text as="h1" size={400} weight="semibold">
          {strings.Ui.AppTitle}
        </Text>
        <Caption1 className={styles.muted}>{caption}</Caption1>
      </div>
      <Badge
        appearance="tint"
        color="brand"
        icon={<LockClosed16Regular />}
      >
        {strings.Ui.ReadOnly}
      </Badge>
    </header>
  );
}

function TilesSkeleton(): React.ReactElement {
  const styles = useAuditOverviewStyles();
  return (
    <Skeleton
      className={styles.skeleton}
      aria-label={strings.Ui.Loading}
      animation="wave"
    >
      {Array.from({ length: 7 }, (_, index) => (
        <SkeletonItem key={index} shape="rectangle" size={64} />
      ))}
    </Skeleton>
  );
}

/** Placeholder shown while the administrator role check runs. */
export function AuditOverviewSkeleton({
  layout,
}: IAuditOverviewSkeletonProps): React.ReactElement {
  const styles = useAuditOverviewStyles(layout);
  return (
    <section className={styles.root} aria-busy="true">
      <OverviewHeader caption={strings.Ui.AppSubtitle} />
      <TilesSkeleton />
    </section>
  );
}

function OverviewDetailsCard({
  icon,
  title,
  subtitle,
  badges,
  children,
}: IOverviewDetailsCardProps): React.ReactElement {
  const styles = useAuditOverviewStyles();
  const drawer = useDrawerStyles();
  return (
    <article className={styles.details} aria-label={title}>
      <div className={styles.detailsHeader}>
        <span className={drawer.title}>
          <span className={drawer.titleIcon} aria-hidden="true">
            {icon}
          </span>
          <span className={drawer.titleText}>
            <Text as="h2" size={400} weight="semibold">
              {title}
            </Text>
            {subtitle && <Caption1>{subtitle}</Caption1>}
          </span>
        </span>
        <div className={drawer.context}>{badges}</div>
      </div>
      <div className={styles.detailsBody}>{children}</div>
    </article>
  );
}

/**
 * Compact, mobile-first summary of the audit: tiles that open the full audit
 * on the matching view, or the details of the item a request asks about.
 */
export function AuditOverview({
  data,
  formatDate,
  focus,
  layout,
  onExpand,
}: IAuditOverviewProps): React.ReactElement {
  const styles = useAuditOverviewStyles(layout);
  const snapshot = data.snapshot;
  const [view, setView] = useAtom(viewAtom);
  const [filters, setFilters] = useAtom(permissionFiltersAtom);
  const setRequestedPermission = useSetAtom(requestedPermissionAtom);
  const setRequestedApp = useSetAtom(requestedAppAtom);
  const setRequestedFunctionApp = useSetAtom(requestedFunctionAppAtom);
  const result = React.useMemo((): IAuditQueryResult | undefined => {
    if (!focus || !snapshot) return undefined;
    try {
      return runAuditQuery(snapshot, focus);
    } catch (error) {
      logError("Overview", error);
      return undefined;
    }
  }, [focus, snapshot]);

  const openPermission = (permission: IPermissionRow): void => {
    setRequestedPermission(permission);
    setView("permissions");
    onExpand();
  };
  const openApp = (app: IAppPackage): void => {
    setRequestedApp(app);
    setView("applications");
    onExpand();
  };
  const openFunctionApp = (app: IFunctionAppRow): void => {
    setRequestedFunctionApp(app);
    setView("functions");
    onExpand();
  };

  const matches: IOverviewMatch[] | undefined = !result
    ? undefined
    : result.kind === "permissions"
      ? result.permissions.map((permission) => ({
          key: permission.key,
          icon: <Key20Regular />,
          title: permission.scope,
          subtitle: permission.resource,
          badges: (
            <>
              <ClassificationBadge value={permission.classification} />
              <RiskBadge value={permission.risk} />
            </>
          ),
          open: () => openPermission(permission),
        }))
      : result.kind === "applications"
        ? result.applications.map(({ app }) => ({
            key: app.key,
            icon: <AppGeneric20Regular />,
            title: app.title,
            subtitle: app.fileName,
            badges: <AppStateBadges app={app} />,
            open: () => openApp(app),
          }))
        : result.kind === "functionApps"
          ? result.functionApps.map((app) => ({
              key: app.id,
              icon: <Flash20Regular />,
              title: app.name,
              subtitle: `${app.subscription} · ${app.resourceGroup}`,
              badges: <FunctionStatusBadge value={app.status} />,
              open: () => openFunctionApp(app),
            }))
          : undefined;
  const single = matches?.length === 1 ? matches[0] : undefined;

  const details = (): React.ReactNode => {
    if (!snapshot || !result) return undefined;
    if (result.kind === "permissions") {
      const permission = result.permissions[0];
      return (
        <OverviewDetailsCard
          icon={<Key24Regular />}
          title={permission.scope}
          subtitle={permission.scopeDisplayName ?? permission.resource}
          badges={
            <>
              <Badge
                appearance="tint"
                color="brand"
                icon={<AppGeneric20Regular />}
              >
                {permission.resource}
              </Badge>
              <ClassificationBadge value={permission.classification} />
              <RiskBadge value={permission.risk} />
            </>
          }
        >
          <PermissionDetails
            permission={permission}
            functionApps={snapshot.functionApps?.apps}
            onOpenApp={openApp}
            onOpenFunctionApp={openFunctionApp}
          />
        </OverviewDetailsCard>
      );
    }
    if (result.kind === "applications") {
      const { app } = result.applications[0];
      return (
        <OverviewDetailsCard
          icon={<AppGeneric24Regular />}
          title={app.title}
          subtitle={app.fileName}
          badges={<AppStateBadges app={app} />}
        >
          <ApplicationDetails
            app={app}
            permissions={snapshot.permissions}
            formatDate={formatDate}
            onOpenPermission={openPermission}
          />
        </OverviewDetailsCard>
      );
    }
    if (result.kind === "functionApps") {
      const app = result.functionApps[0];
      return (
        <OverviewDetailsCard
          icon={<Flash24Regular />}
          title={app.name}
          subtitle={app.hostNames[0] ?? app.resourceGroup}
          badges={<FunctionStatusBadge value={app.status} />}
        >
          <FunctionAppDetails
            app={app}
            spfxAppId={snapshot.principal.appId}
            onOpenPermission={openPermission}
          />
        </OverviewDetailsCard>
      );
    }
    return undefined;
  };

  const tiles = (): React.ReactNode =>
    snapshot && (
      <>
        <section className={styles.section}>
          <Subtitle2 as="h2" className={styles.sectionTitle}>
            {strings.Ui.PermissionsTab}
          </Subtitle2>
          <SummaryCards
            label={strings.Ui.Summary}
            cards={permissionCards}
            rows={snapshot.permissions}
            filter={view === "permissions" ? filters : EMPTY_FILTERS}
            emptyFilter={EMPTY_FILTERS}
            size="small"
            toggle={false}
            onFilter={(filter) => {
              setFilters(filter);
              setView("permissions");
              onExpand();
            }}
          />
        </section>
        <section className={styles.section}>
          <Subtitle2 as="h2" className={styles.sectionTitle}>
            {strings.Ui.OverviewExplore}
          </Subtitle2>
          <SummaryCards<IAuditSnapshot, AuditView>
            label={strings.Ui.OverviewExplore}
            cards={areaCards.filter(
              (card) => card.filter !== "functions" || snapshot.functionApps,
            )}
            rows={[snapshot]}
            filter={view}
            emptyFilter="permissions"
            size="small"
            toggle={false}
            onFilter={(next) => {
              setView(next);
              onExpand();
            }}
          />
        </section>
      </>
    );

  const content = (): React.ReactNode => {
    if (!snapshot) return <TilesSkeleton />;
    if (single) return details();
    if (matches?.length)
      return (
        <section className={styles.section}>
          <Subtitle2 as="h2" className={styles.sectionTitle}>
            {strings.Ui.OverviewMatches.replace(
              "{0}",
              matches.length.toLocaleString(),
            )}
          </Subtitle2>
          <ul className={styles.matches}>
            {matches.slice(0, MATCH_LIMIT).map((match) => (
              <li key={match.key}>
                <Button
                  className={styles.match}
                  appearance="subtle"
                  onClick={match.open}
                >
                  <span className={styles.matchIcon} aria-hidden="true">
                    {match.icon}
                  </span>
                  <span className={styles.matchText}>
                    <Text weight="semibold">{match.title}</Text>
                    <Caption1 className={styles.muted}>
                      {match.subtitle}
                    </Caption1>
                    <span className={styles.matchBadges}>{match.badges}</span>
                  </span>
                  <ChevronRight20Regular aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
          {matches.length > MATCH_LIMIT && (
            <Button appearance="transparent" onClick={onExpand}>
              {strings.Ui.OverviewShowAll.replace(
                "{0}",
                matches.length.toLocaleString(),
              )}
            </Button>
          )}
        </section>
      );
    return (
      <>
        {matches && (
          <MessageBar intent="info">
            <MessageBarBody>{strings.Ui.OverviewNoMatches}</MessageBarBody>
          </MessageBar>
        )}
        {tiles()}
      </>
    );
  };

  return (
    <section className={styles.root} aria-label={strings.Ui.AppTitle}>
      <OverviewHeader
        caption={
          snapshot
            ? strings.Ui.UpdatedAt.replace(
                "{0}",
                formatDate(snapshot.loadedAt),
              )
            : strings.Ui.AppSubtitle
        }
      />
      {data.error && (
        <MessageBar intent="error">
          <MessageBarBody>{data.error}</MessageBarBody>
          <MessageBarActions>
            <Button
              size="small"
              icon={<ArrowClockwise20Regular />}
              onClick={data.refresh}
            >
              {strings.Ui.Retry}
            </Button>
          </MessageBarActions>
        </MessageBar>
      )}
      {snapshot && snapshot.issues.length > 0 && (
        <MessageBar intent="warning" layout="multiline">
          <MessageBarBody>
            <MessageBarTitle>
              {strings.Ui.ScanIssuesTitle.replace(
                "{0}",
                String(snapshot.issues.length),
              )}
            </MessageBarTitle>
            {strings.Ui.ScanIssuesDescription}
          </MessageBarBody>
        </MessageBar>
      )}
      <div className={styles.body}>{content()}</div>
      <footer className={styles.footer}>
        <Caption1 className={styles.hint}>
          {snapshot && !matches?.length ? strings.Ui.OverviewHint : undefined}
        </Caption1>
        <Button
          className={styles.action}
          appearance="primary"
          icon={<FullScreenMaximize20Regular />}
          disabled={!snapshot}
          onClick={single ? single.open : onExpand}
        >
          {single ? strings.Ui.OpenInFullAudit : strings.Ui.OpenFullAudit}
        </Button>
      </footer>
    </section>
  );
}
