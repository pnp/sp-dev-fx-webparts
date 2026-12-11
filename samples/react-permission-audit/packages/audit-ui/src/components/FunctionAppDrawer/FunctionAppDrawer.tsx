import * as React from "react";
import {
  OverlayDrawer,
  DrawerHeader,
  DrawerHeaderTitle,
  DrawerBody,
  DrawerFooter,
  Badge,
  Button,
  Caption1,
  Link,
  MessageBar,
  MessageBarBody,
  Text,
} from "@fluentui/react-components";
import {
  Dismiss20Regular,
  Flash24Regular,
  Open16Regular,
} from "@fluentui/react-icons";
import { ErrorBoundary } from "react-error-boundary";
import * as strings from "AuditUiStrings";
import type {
  FunctionFinding,
} from "../../models/Audit";
import type {
  IFunctionAppDetailsProps,
  IFunctionAppDrawerProps,
  IValuesProps,
} from "../../models/Components";
import { getFunctionFindings } from "@spfx-permission-audit/audit-core";
import { useDrawerStyles } from "../../styles/useDrawerStyles";
import { logError } from "../../hooks/useLogging";
import { ShowError } from "../../controls/ShowError/ShowError";
import {
  FunctionStateBadge,
  FunctionStatusBadge,
  RiskBadge,
  SpfxClientBadge,
} from "../StatusBadges/StatusBadges";
import { Attribute, DrawerSection } from "../DrawerSection/DrawerSection";

const findingMessages: Record<FunctionFinding, string> = {
  spfxBlocked: strings.Ui.FindingSpfxBlocked,
  noCors: strings.Ui.FindingNoCors,
  authOff: strings.Ui.FindingAuthOff,
  anonymous: strings.Ui.FindingAnonymous,
  anyClient: strings.Ui.FindingAnyClient,
  stopped: strings.Ui.FindingStopped,
};

const findingIntents: Record<FunctionFinding, "error" | "warning" | "info"> = {
  spfxBlocked: "error",
  noCors: "error",
  authOff: "warning",
  anonymous: "warning",
  anyClient: "warning",
  stopped: "info",
};

function Values({ values }: IValuesProps): React.ReactElement {
  const styles = useDrawerStyles();
  return values.length ? (
    <span className={styles.mono}>{values.join(", ")}</span>
  ) : (
    <>—</>
  );
}

export function FunctionAppDetails({
  app,
  spfxAppId,
  onOpenPermission,
}: IFunctionAppDetailsProps): React.ReactElement {
  const styles = useDrawerStyles();
  const findings = app.apis.length ? getFunctionFindings(app) : [];
  return (
    <div className={styles.sections}>
      {app.readError ? (
        <MessageBar intent="error">
          <MessageBarBody>{app.readError}</MessageBarBody>
        </MessageBar>
      ) : (
        !app.apis.length && (
          <MessageBar intent="info">
            <MessageBarBody>{strings.Ui.FunctionNotSpfxMessage}</MessageBarBody>
          </MessageBar>
        )
      )}
      {app.status === "ok" && (
        <MessageBar intent="success">
          <MessageBarBody>{strings.Ui.FunctionOkMessage}</MessageBarBody>
        </MessageBar>
      )}
      {findings.map((finding) => (
        <MessageBar key={finding} intent={findingIntents[finding]}>
          <MessageBarBody>
            {findingMessages[finding].replace("{0}", spfxAppId)}
          </MessageBarBody>
        </MessageBar>
      ))}
      {app.apis.length > 0 && (
        <DrawerSection title={strings.Ui.GrantedApis} count={app.apis.length}>
          <ul className={styles.appList}>
            {app.apis.map((api) => (
              <li key={api.resourceId} className={styles.appItem}>
                <div className={styles.appHeader}>
                  <Text weight="semibold">{api.displayName}</Text>
                  <Caption1 className={styles.mono}>{api.appId}</Caption1>
                </div>
                <div className={styles.appMeta}>
                  {api.permissions.map((permission) => (
                    <React.Fragment key={permission.key}>
                      <Link onClick={() => onOpenPermission(permission)}>
                        {permission.scope}
                      </Link>
                      <RiskBadge value={permission.risk} />
                    </React.Fragment>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </DrawerSection>
      )}
      <DrawerSection title={strings.Ui.AuthenticationAndCors}>
        <dl className={styles.attributes}>
          <Attribute label={strings.Ui.EntraAuthentication}>
            {app.entraAuth ? strings.Ui.On : strings.Ui.Off}
          </Attribute>
          <Attribute label={strings.Ui.ColumnSpfxClient}>
            <SpfxClientBadge value={app.spfxClient} />
          </Attribute>
          <Attribute label={strings.Ui.ClientId}>
            <span className={styles.mono}>{app.clientId || "—"}</span>
          </Attribute>
          <Attribute label={strings.Ui.AllowedAudiences}>
            <Values values={app.audiences} />
          </Attribute>
          <Attribute label={strings.Ui.AllowedClientApplications} wide>
            {app.allowedApplications.length ? (
              <Values values={app.allowedApplications} />
            ) : (
              strings.Ui.AnyClientApplication
            )}
          </Attribute>
          <Attribute label={strings.Ui.CorsAllowedOrigins} wide>
            <Values values={app.corsOrigins} />
          </Attribute>
        </dl>
      </DrawerSection>
      <DrawerSection title={strings.Ui.FunctionAppDetails}>
        <dl className={styles.attributes}>
          <Attribute label={strings.Ui.ColumnSubscription}>
            {app.subscription}
          </Attribute>
          <Attribute label={strings.Ui.ResourceGroup}>
            {app.resourceGroup}
          </Attribute>
          <Attribute label={strings.Ui.HostNames} wide>
            <Values values={app.hostNames} />
          </Attribute>
          <Attribute label={strings.Ui.ResourceId} wide>
            <span className={styles.mono}>{app.id}</span>
          </Attribute>
        </dl>
      </DrawerSection>
    </div>
  );
}

export function FunctionAppDrawer({
  app,
  onClose,
  ...props
}: IFunctionAppDrawerProps): React.ReactElement {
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
              <Flash24Regular />
            </span>
            <span className={styles.titleText}>
              <span>{app?.name}</span>
              <Caption1>{app?.hostNames[0] ?? app?.resourceGroup}</Caption1>
            </span>
          </span>
        </DrawerHeaderTitle>
        {app && (
          <div className={styles.context}>
            <FunctionStatusBadge value={app.status} />
            <FunctionStateBadge state={app.state} />
            {app.isSlot && (
              <Badge appearance="outline" color="informative" size="small">
                {strings.Ui.DeploymentSlot}
              </Badge>
            )}
          </div>
        )}
      </DrawerHeader>
      <DrawerBody className={styles.body}>
        <ErrorBoundary
          resetKeys={[app]}
          onError={(error) => logError("FunctionAppDrawer", error)}
          fallbackRender={() => (
            <ShowError
              title={strings.Ui.DetailsUnavailable}
              message={strings.Ui.UnexpectedError}
            />
          )}
        >
          {app && <FunctionAppDetails app={app} {...props} />}
        </ErrorBoundary>
      </DrawerBody>
      <DrawerFooter className={styles.footer}>
        <Caption1>{strings.Ui.ReadOnly}</Caption1>
        {app && (
          <Link
            className={styles.link}
            href={app.portalUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {strings.Ui.OpenInAzurePortal}
            <Open16Regular aria-hidden="true" />
          </Link>
        )}
      </DrawerFooter>
    </OverlayDrawer>
  );
}
