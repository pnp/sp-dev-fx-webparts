import * as React from "react";
import {
  Badge,
  Button,
  Caption1,
  NavDrawer,
  NavDrawerBody,
  NavDrawerFooter,
  NavDrawerHeader,
  NavItem,
  NavSectionHeader,
  Tooltip,
} from "@fluentui/react-components";
import {
  AppsList20Regular,
  Flash20Regular,
  Key20Regular,
  Navigation20Regular,
} from "@fluentui/react-icons";
import * as strings from "AuditUiStrings";
import type { AuditView } from "../../models/State";
import type { IAuditNavigationProps } from "../../models/Components";
import { useAuditNavigationStyles } from "../../styles/useAuditNavigationStyles";

export const viewIcons: Record<AuditView, React.ReactElement> = {
  permissions: <Key20Regular />,
  applications: <AppsList20Regular />,
  functions: <Flash20Regular />,
};

export const viewLabels: Record<AuditView, string> = {
  permissions: strings.Ui.PermissionsTab,
  applications: strings.Ui.ApplicationsTab,
  functions: strings.Ui.FunctionsTab,
};

const views: readonly AuditView[] = [
  "permissions",
  "applications",
  "functions",
];

export function AuditNavigation({
  id,
  open,
  compact,
  selected,
  counts,
  hiddenViews,
  catalogCount,
  onSelect,
  onClose,
}: IAuditNavigationProps): React.ReactElement {
  const styles = useAuditNavigationStyles();
  const visibleViews = hiddenViews
    ? views.filter((view) => !hiddenViews.includes(view))
    : views;
  return (
    <NavDrawer
      id={id}
      className={styles.root}
      type={compact ? "overlay" : "inline"}
      open={open}
      role={compact ? "dialog" : "complementary"}
      aria-label={strings.Ui.Navigation}
      selectedValue={selected}
      onOpenChange={(_, data) => {
        if (!data.open) onClose();
      }}
      onNavItemSelect={(_, data) => {
        const view = views.find((item) => item === data.value);
        if (view) {
          onSelect(view);
          if (compact) onClose();
        }
      }}
    >
      <NavDrawerHeader className={styles.header}>
        <Tooltip content={strings.Ui.CollapseNavigation} relationship="label">
          <Button
            className={styles.toggle}
            appearance="subtle"
            icon={<Navigation20Regular />}
            aria-label={strings.Ui.CollapseNavigation}
            aria-controls={id}
            aria-expanded={open}
            onClick={onClose}
          />
        </Tooltip>
        <span className={styles.label}>{strings.Ui.Navigation}</span>
      </NavDrawerHeader>
      <NavDrawerBody className={styles.body}>
        <nav aria-label={strings.Ui.Navigation}>
          <NavSectionHeader>{strings.Ui.AuditSection}</NavSectionHeader>
          {visibleViews.map((view) => {
            const count = counts?.[view];
            return (
              <NavItem
                key={view}
                className={styles.item}
                value={view}
                icon={viewIcons[view]}
                aria-label={
                  count !== undefined
                    ? `${viewLabels[view]} (${count})`
                    : undefined
                }
              >
                {viewLabels[view]}
                {count !== undefined && (
                  <Badge
                    className={styles.count}
                    appearance="tint"
                    size="small"
                    aria-hidden="true"
                  >
                    {count.toLocaleString()}
                  </Badge>
                )}
              </NavItem>
            );
          })}
        </nav>
      </NavDrawerBody>
      {catalogCount !== undefined && (
        <NavDrawerFooter className={styles.footer}>
          <Caption1>
            {strings.Ui.CatalogsScanned.replace("{0}", String(catalogCount))}
          </Caption1>
        </NavDrawerFooter>
      )}
    </NavDrawer>
  );
}
