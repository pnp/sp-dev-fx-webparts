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
  Tooltip,
} from "@fluentui/react-components";
import {
  AppGeneric20Regular,
  Dismiss20Regular,
  Key24Regular,
  Open16Regular,
} from "@fluentui/react-icons";
import { ErrorBoundary } from "react-error-boundary";
import * as strings from "AuditUiStrings";
import type {
  IFunctionAppRow,
  IPermissionRow,
  IServicePrincipalInfo,
} from "../../models/Audit";
import type {
  IAppStateBadgesProps,
  IPermissionDrawerProps,
} from "../../models/Components";
import { useDrawerStyles } from "../../styles/useDrawerStyles";
import { logError } from "../../hooks/useLogging";
import { ShowError } from "../../controls/ShowError/ShowError";
import {
  ClassificationBadge,
  ConsentBadge,
  FunctionStateBadge,
  FunctionStatusBadge,
  RiskBadge,
} from "../StatusBadges/StatusBadges";
import { Attribute, DrawerSection } from "../DrawerSection/DrawerSection";
import { AppPackageCard } from "../AppPackageCard/AppPackageCard";

export function entraPermissionsUrl(principal: IServicePrincipalInfo): string {
  return `https://entra.microsoft.com/#view/Microsoft_AAD_IAM/ManagedAppMenuBlade/~/Permissions/objectId/${encodeURIComponent(principal.id)}/appId/${encodeURIComponent(principal.appId)}`;
}

export function AppStateBadges({
  app,
}: IAppStateBadgesProps): React.ReactElement {
  return (
    <>
      <Badge
        appearance="tint"
        color={app.deployed ? "success" : "subtle"}
        size="small"
      >
        {app.deployed ? strings.Ui.Deployed : strings.Ui.NotDeployed}
      </Badge>
      {app.tenantWide && (
        <Badge appearance="tint" color="brand" size="small">
          {strings.Ui.TenantWide}
        </Badge>
      )}
      <Badge appearance="outline" color="informative" size="small">
        {app.catalogKind === "tenant"
          ? strings.Ui.TenantCatalog
          : strings.Ui.SiteCatalog}
      </Badge>
    </>
  );
}

function classificationMessage(permission: IPermissionRow): {
  intent: "success" | "info" | "warning";
  text: string;
} {
  if (permission.classification === "declared")
    return {
      intent: "success",
      text: strings.Ui.DeclaredMessage.replace(
        "{0}",
        String(permission.apps.length),
      ),
    };
  if (permission.classification === "microsoftDefault")
    return { intent: "info", text: strings.Ui.MicrosoftDefaultMessage };
  return { intent: "warning", text: strings.Ui.NotDeclaredMessage };
}

function FunctionAppsSection({
  permission,
  functionApps,
  onOpenFunctionApp,
}: Pick<IPermissionDrawerProps, "onOpenFunctionApp"> & {
  permission: IPermissionRow;
  functionApps: readonly IFunctionAppRow[];
}): React.ReactElement {
  const styles = useDrawerStyles();
  const apps = functionApps.filter((app) =>
    app.apis.some((api) => api.resourceId === permission.resourceId),
  );
  return (
    <DrawerSection title={strings.Ui.FunctionAppsUsingApi} count={apps.length}>
      {apps.length ? (
        <ul className={styles.appList}>
          {apps.map((app) => (
            <li key={app.id} className={styles.appItem}>
              <div className={styles.appHeader}>
                <Tooltip
                  content={strings.Ui.ViewFunctionApp}
                  relationship="description"
                >
                  <Link onClick={() => onOpenFunctionApp(app)}>
                    <Text weight="semibold">{app.name}</Text>
                  </Link>
                </Tooltip>
                <FunctionStatusBadge value={app.status} />
              </div>
              <div className={styles.appMeta}>
                <Caption1>
                  {app.subscription} · {app.resourceGroup}
                </Caption1>
                <FunctionStateBadge state={app.state} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Body1>{strings.Ui.NoFunctionAppsUseApi}</Body1>
      )}
    </DrawerSection>
  );
}

export function PermissionDetails({
  permission,
  functionApps,
  onOpenApp,
  onOpenFunctionApp,
}: Pick<
  IPermissionDrawerProps,
  "functionApps" | "onOpenApp" | "onOpenFunctionApp"
> & {
  permission: IPermissionRow;
}): React.ReactElement {
  const styles = useDrawerStyles();
  const message = classificationMessage(permission);
  return (
    <div className={styles.sections}>
      <MessageBar intent={message.intent}>
        <MessageBarBody>{message.text}</MessageBarBody>
      </MessageBar>
      <DrawerSection
        title={strings.Ui.AppsUsingPermission}
        count={permission.apps.length}
      >
        {permission.apps.length ? (
          <div className={styles.cardList}>
            {permission.apps.map((app) => (
              <AppPackageCard key={app.key} app={app} onOpen={onOpenApp} />
            ))}
          </div>
        ) : (
          <Body1>{strings.Ui.NoAppsUsePermission}</Body1>
        )}
      </DrawerSection>
      {functionApps && !permission.isMicrosoftResource && (
        <FunctionAppsSection
          permission={permission}
          functionApps={functionApps}
          onOpenFunctionApp={onOpenFunctionApp}
        />
      )}
      <DrawerSection title={strings.Ui.PermissionDetails}>
        <dl className={styles.attributes}>
          <Attribute label={strings.Ui.ColumnResource}>
            {permission.resource}
          </Attribute>
          <Attribute label={strings.Ui.ResourceAppId}>
            <span className={styles.mono}>
              {permission.resourceAppId || "—"}
            </span>
          </Attribute>
          <Attribute label={strings.Ui.ColumnPermission}>
            {permission.scope}
          </Attribute>
          <Attribute label={strings.Ui.ColumnConsent}>
            <ConsentBadge
              value={permission.consent}
              userCount={permission.userConsentCount}
            />
          </Attribute>
          {permission.scopeDescription && (
            <Attribute label={strings.Ui.Description} wide>
              {permission.scopeDescription}
            </Attribute>
          )}
          <Attribute label={strings.Ui.ResourcePublisher}>
            {permission.isMicrosoftResource
              ? strings.Ui.PublisherMicrosoft
              : strings.Ui.PublisherOrganization}
          </Attribute>
          <Attribute label={strings.Ui.GrantIds} wide>
            <span className={styles.mono}>
              {permission.grantIds.join(", ")}
            </span>
          </Attribute>
        </dl>
      </DrawerSection>
    </div>
  );
}

export function PermissionDrawer({
  permission,
  principal,
  functionApps,
  onClose,
  onOpenApp,
  onOpenFunctionApp,
}: IPermissionDrawerProps): React.ReactElement {
  const styles = useDrawerStyles();
  return (
    <OverlayDrawer
      className={styles.drawer}
      position="end"
      open={!!permission}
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
              <Key24Regular />
            </span>
            <span className={styles.titleText}>
              <span>{permission?.scope}</span>
              <Caption1>
                {permission?.scopeDisplayName ?? permission?.resource}
              </Caption1>
            </span>
          </span>
        </DrawerHeaderTitle>
        {permission && (
          <div className={styles.context}>
            <Badge
              appearance="tint"
              color="brand"
              icon={<AppGeneric20Regular />}
            >
              {permission.resource}
            </Badge>
            <ClassificationBadge value={permission.classification} />
            <RiskBadge value={permission.risk} />
          </div>
        )}
      </DrawerHeader>
      <DrawerBody className={styles.body}>
        <ErrorBoundary
          resetKeys={[permission]}
          onError={(error) => logError("PermissionDrawer", error)}
          fallbackRender={() => (
            <ShowError
              title={strings.Ui.DetailsUnavailable}
              message={strings.Ui.UnexpectedError}
            />
          )}
        >
          {permission && (
            <PermissionDetails
              permission={permission}
              functionApps={functionApps}
              onOpenApp={onOpenApp}
              onOpenFunctionApp={onOpenFunctionApp}
            />
          )}
        </ErrorBoundary>
      </DrawerBody>
      <DrawerFooter className={styles.footer}>
        <Caption1>{principal.displayName}</Caption1>
        <Link
          className={styles.link}
          href={entraPermissionsUrl(principal)}
          target="_blank"
          rel="noopener noreferrer"
        >
          {strings.Ui.ReviewInEntra}
          <Open16Regular aria-hidden="true" />
        </Link>
      </DrawerFooter>
    </OverlayDrawer>
  );
}
