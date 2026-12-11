import * as React from "react";
import { Caption1, Text } from "@fluentui/react-components";
import { AppGeneric20Regular, Open16Regular } from "@fluentui/react-icons";
import * as strings from "AuditUiStrings";
import type { IAppPackageCardProps } from "../../models/Components";
import { useAppPackageCardStyles } from "../../styles/useAppPackageCardStyles";
import { AppStateBadges } from "../PermissionDrawer/PermissionDrawer";

export function AppPackageCard({
  app,
  onOpen,
}: IAppPackageCardProps): React.ReactElement {
  const styles = useAppPackageCardStyles();
  return (
    <article className={styles.root} aria-label={app.title}>
      <div className={styles.header}>
        <span className={styles.icon} aria-hidden="true">
          <AppGeneric20Regular />
        </span>
        <div className={styles.heading}>
          <Text weight="semibold" size={400} className={styles.title}>
            <button
              type="button"
              className={styles.titleLink}
              onClick={() => onOpen(app)}
            >
              {app.title}
            </button>
          </Text>
          <Caption1 className={styles.subtitle}>
            {app.fileName} · {strings.Ui.Version} {app.version || "—"}
          </Caption1>
        </div>
        <a
          className={styles.action}
          href={app.itemUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          {strings.Ui.OpenInCatalog}
          <Open16Regular aria-hidden="true" />
        </a>
      </div>
      <dl className={styles.meta}>
        <div className={styles.metaItem}>
          <dt className={styles.metaLabel}>{strings.Ui.ColumnCatalog}</dt>
          <dd className={styles.metaValue}>
            {app.catalogKind === "tenant"
              ? strings.Ui.TenantCatalog
              : strings.Ui.SiteCatalog}
          </dd>
        </div>
        <div className={styles.metaItem}>
          <dt className={styles.metaLabel}>{strings.Ui.ProductId}</dt>
          <dd className={`${styles.metaValue} ${styles.mono}`}>
            {app.productId || "—"}
          </dd>
        </div>
        <div className={styles.metaItem}>
          <dt className={styles.metaLabel}>{strings.Ui.Enabled}</dt>
          <dd className={styles.metaValue}>
            {app.enabled ? strings.Ui.Yes : strings.Ui.No}
          </dd>
        </div>
      </dl>
      <div className={styles.badges}>
        <AppStateBadges app={app} />
      </div>
    </article>
  );
}
