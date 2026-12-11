import * as React from "react";
import { useAtom, useSetAtom } from "jotai";
import {
  Badge,
  Button,
  Caption1,
  CardHeader,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  MessageBarTitle,
  Text,
  Title2,
  Tooltip,
  useRestoreFocusTarget,
} from "@fluentui/react-components";
import {
  ChevronDown16Regular,
  ChevronUp16Regular,
  LockClosed16Regular,
  Navigation20Regular,
  Person16Regular,
  ShieldKeyhole24Regular,
  ArrowClockwise20Regular,
} from "@fluentui/react-icons";
import * as strings from "AuditUiStrings";
import { runAuditQuery } from "@spfx-permission-audit/audit-core";
import type { IFunctionAppRow, IPermissionRow } from "../../models/Audit";
import type {
  IAuditContentProps,
  IAuditShellProps,
  IAuditWorkspaceProps,
} from "../../models/Components";
import {
  requestedAppAtom,
  requestedFunctionAppAtom,
  requestedPermissionAtom,
  viewAtom,
} from "../../atoms/auditState";
import { useAdminAccess } from "../../hooks/useAdminAccess";
import { useAuditSnapshot } from "../../hooks/useAuditSnapshot";
import { useAppLayout } from "../../hooks/useAppLayout";
import { logError } from "../../hooks/useLogging";
import { useAppShellStyles } from "../../styles/useAppShellStyles";
import { useWorkspaceStyles } from "../../styles/useWorkspaceStyles";
import {
  WorkspaceLoadingSkeleton,
  DirectoryLoadingSkeleton,
} from "../LoadingSkeleton/LoadingSkeleton";
import { WorkspaceStateCard } from "../WorkspaceStateCard/WorkspaceStateCard";
import {
  AuditOverview,
  AuditOverviewSkeleton,
} from "../AuditOverview/AuditOverview";
import { PermissionsView } from "../PermissionsView/PermissionsView";
import { ApplicationsView } from "../ApplicationsView/ApplicationsView";
import { FunctionAppsView } from "../FunctionAppsView/FunctionAppsView";
import {
  AuditNavigation,
  viewIcons,
  viewLabels,
} from "../AuditNavigation/AuditNavigation";

function AuditShell({
  data,
  roles,
  formatDate,
  layout: layoutOptions,
  hideFunctions,
}: IAuditShellProps): React.ReactElement {
  const shell = React.useRef<HTMLElement>(null);
  const navigationToggle = React.useRef<HTMLButtonElement>(null);
  const restoreFocusTarget = useRestoreFocusTarget();
  const layout = useAppLayout(shell, layoutOptions);
  const navigationId = `spa-navigation-${React.useId().replace(/[^A-Za-z0-9_-]/g, "")}`;
  const styles = useAppShellStyles(layout.height, layoutOptions);
  const workspace = useWorkspaceStyles();
  const [view, setView] = useAtom(viewAtom);
  const [issuesOpen, setIssuesOpen] = React.useState(false);
  const [requestedPermission, setRequestedPermission] = useAtom(
    requestedPermissionAtom,
  );
  const [requestedApp, setRequestedApp] = useAtom(requestedAppAtom);
  const [requestedFunctionApp, setRequestedFunctionApp] = useAtom(
    requestedFunctionAppAtom,
  );
  const clearRequestedPermission = React.useCallback(
    () => setRequestedPermission(undefined),
    [setRequestedPermission],
  );
  const clearRequestedApp = React.useCallback(
    () => setRequestedApp(undefined),
    [setRequestedApp],
  );
  const clearRequestedFunctionApp = React.useCallback(
    () => setRequestedFunctionApp(undefined),
    [setRequestedFunctionApp],
  );
  const openPermission = (permission: IPermissionRow): void => {
    setRequestedPermission(permission);
    setView("permissions");
  };
  const openFunctionApp = (app: IFunctionAppRow): void => {
    if (hideFunctions) return;
    setRequestedFunctionApp(app);
    setView("functions");
  };
  const snapshot = data.snapshot;
  // When the Azure surface is hidden, never render the functions view even
  // if the view state points there (e.g. a focus request from a query).
  const effectiveView =
    hideFunctions && view === "functions" ? "permissions" : view;

  return (
    <main ref={shell} className={styles.root}>
      <AuditNavigation
        id={navigationId}
        open={layout.navigationOpen}
        compact={layout.compact}
        selected={effectiveView}
        hiddenViews={hideFunctions ? ["functions"] : undefined}
        counts={
          snapshot
            ? {
                permissions: snapshot.permissions.length,
                applications: snapshot.apps.length,
                functions: snapshot.functionApps?.error
                  ? undefined
                  : snapshot.functionApps?.apps.length,
              }
            : undefined
        }
        catalogCount={snapshot?.catalogs.length}
        onSelect={setView}
        onClose={() => {
          layout.closeNavigation();
          // The header toggle is only rendered once the inline navigation closes.
          if (!layout.compact)
            setTimeout(() => navigationToggle.current?.focus(), 0);
        }}
      />
      <div className={styles.workspace}>
        <header className={styles.header}>
          {(!layout.navigationOpen || layout.compact) && (
            <Tooltip content={strings.Ui.ExpandNavigation} relationship="label">
              <Button
                {...restoreFocusTarget}
                ref={navigationToggle}
                className={styles.toggle}
                appearance="subtle"
                icon={<Navigation20Regular />}
                onClick={layout.toggleNavigation}
                aria-label={strings.Ui.ExpandNavigation}
                aria-expanded={layout.navigationOpen}
                aria-controls={navigationId}
              />
            </Tooltip>
          )}
          <CardHeader
            className={styles.cardHeader}
            image={
              <div className={styles.mark} aria-hidden="true">
                <ShieldKeyhole24Regular />
              </div>
            }
            header={
              <Text as="h1" size={400} weight="semibold">
                {strings.Ui.AppTitle}
              </Text>
            }
            description={
              !layout.compact ? (
                <Caption1>
                  {snapshot
                    ? `${snapshot.principal.displayName} · ${snapshot.principal.appId}`
                    : strings.Ui.AppSubtitle}
                </Caption1>
              ) : undefined
            }
          />
          <div className={workspace.headerMeta}>
            {snapshot && !layout.compact && (
              <Caption1 className={workspace.muted}>
                {strings.Ui.UpdatedAt.replace(
                  "{0}",
                  formatDate(snapshot.loadedAt),
                )}
              </Caption1>
            )}
            {!layout.compact && roles.length > 0 && (
              <Tooltip
                content={strings.Ui.SignedInWithRole}
                relationship="description"
              >
                <Badge
                  appearance="outline"
                  color="brand"
                  icon={<Person16Regular />}
                >
                  {roles[0]}
                </Badge>
              </Tooltip>
            )}
            <Badge
              appearance="tint"
              color="brand"
              icon={<LockClosed16Regular />}
            >
              {strings.Ui.ReadOnly}
            </Badge>
          </div>
        </header>
        <div className={styles.content}>
          {data.error && (
            <MessageBar intent="error" className={workspace.feedback}>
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
            <MessageBar
              intent="warning"
              layout="multiline"
              className={workspace.feedback}
            >
              <MessageBarBody>
                <MessageBarTitle>
                  {strings.Ui.ScanIssuesTitle.replace(
                    "{0}",
                    String(snapshot.issues.length),
                  )}
                </MessageBarTitle>
                {strings.Ui.ScanIssuesDescription}
                {issuesOpen && (
                  <ul className={workspace.issues}>
                    {snapshot.issues.map((issue, index) => (
                      <li key={index}>{issue}</li>
                    ))}
                  </ul>
                )}
              </MessageBarBody>
              <MessageBarActions>
                <Button
                  size="small"
                  appearance="transparent"
                  icon={
                    issuesOpen ? (
                      <ChevronUp16Regular />
                    ) : (
                      <ChevronDown16Regular />
                    )
                  }
                  aria-expanded={issuesOpen}
                  onClick={() => setIssuesOpen((value) => !value)}
                >
                  {issuesOpen ? strings.Ui.HideDetails : strings.Ui.ShowDetails}
                </Button>
              </MessageBarActions>
            </MessageBar>
          )}
          <div className={workspace.heading}>
            <span className={workspace.headingIcon} aria-hidden="true">
              {viewIcons[effectiveView]}
            </span>
            <Title2 as="h2" className={workspace.headingTitle}>
              {viewLabels[effectiveView]}
            </Title2>
          </div>
          {!snapshot ? (
            <DirectoryLoadingSkeleton />
          ) : effectiveView === "permissions" ? (
            <PermissionsView
              snapshot={snapshot}
              loading={data.loading}
              compact={layout.compact}
              onRefresh={data.refresh}
              onOpenApp={(app) => {
                setRequestedApp(app);
                setView("applications");
              }}
              onOpenFunctionApp={openFunctionApp}
              requestedPermission={requestedPermission}
              onRequestedPermissionHandled={clearRequestedPermission}
            />
          ) : effectiveView === "functions" ? (
            <FunctionAppsView
              scan={snapshot.functionApps}
              spfxAppId={snapshot.principal.appId}
              loading={data.loading}
              compact={layout.compact}
              onRefresh={data.refresh}
              onOpenPermission={openPermission}
              requestedApp={requestedFunctionApp}
              onRequestedAppHandled={clearRequestedFunctionApp}
            />
          ) : (
            <ApplicationsView
              snapshot={snapshot}
              loading={data.loading}
              compact={layout.compact}
              formatDate={formatDate}
              onRefresh={data.refresh}
              onOpenPermission={openPermission}
              requestedApp={requestedApp}
              onRequestedAppHandled={clearRequestedApp}
            />
          )}
        </div>
      </div>
    </main>
  );
}

function AuditContent({
  dataSource,
  formatDate,
  roles,
  layout,
  focus,
  variant = "workspace",
  hideFunctions,
  onExpand,
  onSnapshotLoaded,
}: IAuditContentProps): React.ReactElement {
  const data = useAuditSnapshot(dataSource);
  const snapshot = data.snapshot;
  const setView = useSetAtom(viewAtom);
  const setRequestedPermission = useSetAtom(requestedPermissionAtom);
  const setRequestedApp = useSetAtom(requestedAppAtom);
  const setRequestedFunctionApp = useSetAtom(requestedFunctionAppAtom);
  React.useEffect(() => {
    if (snapshot) onSnapshotLoaded?.(snapshot);
  }, [onSnapshotLoaded, snapshot]);
  const focusApplied = React.useRef(false);
  React.useEffect(() => {
    // The overview shows the focused item itself; the full audit opens its details.
    if (variant !== "workspace" || !focus || !snapshot || focusApplied.current)
      return;
    focusApplied.current = true;
    try {
      const result = runAuditQuery(snapshot, focus);
      if (result.kind === "permissions" && result.permissions.length === 1) {
        setRequestedPermission(result.permissions[0]);
        setView("permissions");
      } else if (
        result.kind === "applications" &&
        result.applications.length === 1
      ) {
        setRequestedApp(result.applications[0].app);
        setView("applications");
      } else if (
        result.kind === "functionApps" &&
        result.functionApps.length === 1 &&
        !hideFunctions
      ) {
        setRequestedFunctionApp(result.functionApps[0]);
        setView("functions");
      }
    } catch (error) {
      // An incomplete request only presets the view, searches and filters.
      logError("Focus", error);
    }
  }, [
    focus,
    setRequestedApp,
    setRequestedFunctionApp,
    setRequestedPermission,
    setView,
    snapshot,
    variant,
  ]);
  const expand = React.useCallback((): void => {
    // The overview already chose the view, filters and details to open.
    focusApplied.current = true;
    onExpand?.();
  }, [onExpand]);

  if (data.error && !snapshot)
    return (
      <WorkspaceStateCard
        denied={false}
        message={data.error}
        onRetry={data.refresh}
        layout={layout}
      />
    );
  return variant === "overview" ? (
    <AuditOverview
      data={data}
      formatDate={formatDate}
      focus={focus}
      layout={layout}
      onExpand={expand}
    />
  ) : (
    <AuditShell
      data={data}
      roles={roles}
      formatDate={formatDate}
      layout={layout}
      hideFunctions={hideFunctions}
    />
  );
}

export function AuditWorkspace(
  props: IAuditWorkspaceProps,
): React.ReactElement {
  const access = useAdminAccess(props.dataSource);
  if (access.loading)
    return props.variant === "overview" ? (
      <AuditOverviewSkeleton layout={props.layout} />
    ) : (
      <WorkspaceLoadingSkeleton layout={props.layout} />
    );
  if (access.error || !access.access?.allowed)
    return (
      <WorkspaceStateCard
        denied={access.denied || !access.access?.allowed}
        message={access.error ?? strings.Ui.AdminRoleRequired}
        accountName={access.access?.accountName}
        onRetry={access.reload}
        layout={props.layout}
      />
    );
  return <AuditContent {...props} roles={access.access.roles} />;
}
