import * as React from "react";
import {
  OverlayDrawer,
  DrawerHeader,
  DrawerHeaderTitle,
  DrawerBody,
  DrawerFooter,
  Badge,
  Body1,
  Button,
  Caption1,
  Link,
  MessageBar,
  MessageBarBody,
  Text,
} from "@fluentui/react-components";
import {
  AppGeneric24Regular,
  CheckmarkCircle16Regular,
  Clock16Regular,
  Dismiss20Regular,
  Open16Regular,
} from "@fluentui/react-icons";
import { ErrorBoundary } from "react-error-boundary";
import * as strings from "AuditUiStrings";
import type {
  IApplicationDetailsProps,
  IApplicationDrawerProps,
} from "../../models/Components";
import { getRequestedPermissions } from "@spfx-permission-audit/audit-core";
import { useDrawerStyles } from "../../styles/useDrawerStyles";
import { logError } from "../../hooks/useLogging";
import { ShowError } from "../../controls/ShowError/ShowError";
import { RiskBadge } from "../StatusBadges/StatusBadges";
import { AppStateBadges } from "../PermissionDrawer/PermissionDrawer";
import { Attribute, DrawerSection } from "../DrawerSection/DrawerSection";

export function ApplicationDetails({
  app,
  permissions,
  formatDate,
  onOpenPermission,
}: IApplicationDetailsProps): React.ReactElement {
  const styles = useDrawerStyles();
  const requested = React.useMemo(
    () => getRequestedPermissions(app, permissions),
    [app, permissions],
  );
  const pending = requested.filter((item) => !item.granted).length;
  return (
    <div className={styles.sections}>
      {app.metadataError && (
        <MessageBar intent="error">
          <MessageBarBody>{app.metadataError}</MessageBarBody>
        </MessageBar>
      )}
      {pending > 0 && (
        <MessageBar intent="warning">
          <MessageBarBody>
            {strings.Ui.PendingMessage.replace("{0}", String(pending))}
          </MessageBarBody>
        </MessageBar>
      )}
      <DrawerSection
        title={strings.Ui.RequestedPermissions}
        count={requested.length}
      >
        {requested.length ? (
          <ul className={styles.appList}>
            {requested.map((item) => (
              <li key={item.key} className={styles.appItem}>
                <div className={styles.appHeader}>
                  {item.permission ? (
                    <Link onClick={() => onOpenPermission(item.permission!)}>
                      <Text weight="semibold">{item.scope}</Text>
                    </Link>
                  ) : (
                    <Text weight="semibold">{item.scope}</Text>
                  )}
                  <Badge
                    appearance="tint"
                    color={item.granted ? "success" : "warning"}
                    icon={
                      item.granted ? (
                        <CheckmarkCircle16Regular />
                      ) : (
                        <Clock16Regular />
                      )
                    }
                  >
                    {item.granted ? strings.Ui.Granted : strings.Ui.NotGranted}
                  </Badge>
                </div>
                <div className={styles.appMeta}>
                  <Caption1>{item.resource}</Caption1>
                  {item.permission && (
                    <RiskBadge value={item.permission.risk} />
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Body1>{strings.Ui.NoPermissionsRequested}</Body1>
        )}
      </DrawerSection>
      <DrawerSection title={strings.Ui.PackageDetails}>
        <dl className={styles.attributes}>
          <Attribute label={strings.Ui.ColumnFile}>{app.fileName}</Attribute>
          <Attribute label={strings.Ui.Version}>{app.version || "—"}</Attribute>
          <Attribute label={strings.Ui.ProductId}>
            <span className={styles.mono}>{app.productId || "—"}</span>
          </Attribute>
          <Attribute label={strings.Ui.Enabled}>
            {app.enabled ? strings.Ui.Yes : strings.Ui.No}
          </Attribute>
          <Attribute label={strings.Ui.Modified}>
            {app.modified ? formatDate(app.modified) : "—"}
          </Attribute>
          <Attribute label={strings.Ui.ColumnCatalog} wide>
            {app.catalogUrl}
          </Attribute>
        </dl>
      </DrawerSection>
    </div>
  );
}

export function ApplicationDrawer({
  app,
  onClose,
  ...props
}: IApplicationDrawerProps): React.ReactElement {
  const styles = useDrawerStyles();
  return (
    <OverlayDrawer
      className={styles.drawer}
      position="end"
      open={!!app}
      onOpenChange={(_, data) => {
        if (!data.open) onClose();
      }}
    >
      <DrawerHeader className={styles.header}>
        <DrawerHeaderTitle
          action={
            <Button
              appearance="subtle"
              shape="circular"
              icon={<Dismiss20Regular />}
              aria-label={strings.Ui.Close}
              onClick={onClose}
            />
          }
        >
          <span className={styles.title}>
            <span className={styles.titleIcon} aria-hidden="true">
              <AppGeneric24Regular />
            </span>
            <span className={styles.titleText}>
              <span>{app?.title}</span>
              <Caption1>{app?.fileName}</Caption1>
            </span>
          </span>
        </DrawerHeaderTitle>
        {app && (
          <div className={styles.context}>
            <AppStateBadges app={app} />
          </div>
        )}
      </DrawerHeader>
      <DrawerBody className={styles.body}>
        <ErrorBoundary
          resetKeys={[app]}
          onError={(error) => logError("ApplicationDrawer", error)}
          fallbackRender={() => (
            <ShowError
              title={strings.Ui.DetailsUnavailable}
              message={strings.Ui.UnexpectedError}
            />
          )}
        >
          {app && <ApplicationDetails app={app} {...props} />}
        </ErrorBoundary>
      </DrawerBody>
      <DrawerFooter className={styles.footer}>
        <Caption1>{strings.Ui.ReadOnly}</Caption1>
        {app && (
          <Link
            className={styles.link}
            href={app.itemUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {strings.Ui.OpenInCatalog}
            <Open16Regular aria-hidden="true" />
          </Link>
        )}
      </DrawerFooter>
    </OverlayDrawer>
  );
}
