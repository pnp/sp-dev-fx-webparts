import * as React from "react";
import {
  Badge,
  Body1,
  Button,
  Caption1,
  Card,
  CardFooter,
  CardHeader,
  Text,
} from "@fluentui/react-components";
import {
  ArrowClockwise20Regular,
  ErrorCircle16Regular,
  ErrorCircle24Regular,
  LockClosed16Regular,
  ShieldLock24Regular,
} from "@fluentui/react-icons";
import * as strings from "AuditUiStrings";
import type { IWorkspaceStateCardProps } from "../../models/Ui";
import { useWorkspaceStateCardStyles } from "../../styles/useWorkspaceStateCardStyles";

export function WorkspaceStateCard({
  denied,
  message,
  accountName,
  onRetry,
  layout,
}: IWorkspaceStateCardProps): React.ReactElement {
  const styles = useWorkspaceStateCardStyles(denied, layout);
  const titleId = React.useId();
  return (
    <div className={styles.page}>
      <Card className={styles.card} role="region" aria-labelledby={titleId}>
        <CardHeader
          image={
            <div className={styles.icon} aria-hidden="true">
              {denied ? <ShieldLock24Regular /> : <ErrorCircle24Regular />}
            </div>
          }
          header={
            <Text weight="semibold" size={300}>
              {strings.Ui.AppTitle}
            </Text>
          }
          description={
            <Caption1 className={styles.muted}>
              {denied ? strings.Ui.AccessCardSubtitle : strings.Ui.AppSubtitle}
            </Caption1>
          }
        />
        <div className={styles.introduction}>
          <Badge
            className={styles.status}
            appearance="tint"
            color={denied ? "warning" : "danger"}
            icon={denied ? <LockClosed16Regular /> : <ErrorCircle16Regular />}
          >
            {denied ? strings.Ui.RestrictedAccess : strings.Ui.ErrorStatus}
          </Badge>
          <Text as="h2" id={titleId} size={600} weight="semibold">
            {denied ? strings.Ui.AccessDenied : strings.Ui.ErrorTitle}
          </Text>
          <Body1 className={styles.muted} role="alert">
            {denied
              ? strings.Ui.AccessDeniedDescription
              : strings.Ui.ErrorDescription}
          </Body1>
        </div>
        {accountName && (
          <div className={styles.account}>
            <Caption1 className={styles.muted}>
              {strings.Ui.SignedInAs}
            </Caption1>
            <Text weight="semibold" className={styles.accountName}>
              {accountName}
            </Text>
          </div>
        )}
        <div className={styles.guidance}>
          <Text weight="semibold">{strings.Ui.AccessNextStep}</Text>
          <Body1 className={styles.muted}>
            {denied
              ? strings.Ui.AccessDeniedGuidance
              : strings.Ui.ErrorGuidance}
          </Body1>
        </div>
        <details className={styles.details}>
          <summary className={styles.summary}>
            {denied ? strings.Ui.AccessDetails : strings.Ui.ErrorDetails}
          </summary>
          <Body1 as="p" className={styles.reason}>
            {message}
          </Body1>
        </details>
        {(onRetry || denied) && (
          <CardFooter className={styles.footer}>
            {onRetry && (
              <Button
                appearance="primary"
                icon={<ArrowClockwise20Regular />}
                onClick={onRetry}
              >
                {denied ? strings.Ui.CheckAccessAgain : strings.Ui.Retry}
              </Button>
            )}
            {denied && (
              <Caption1 className={styles.muted}>
                {strings.Ui.AccessPrivacyNote}
              </Caption1>
            )}
          </CardFooter>
        )}
      </Card>
    </div>
  );
}
