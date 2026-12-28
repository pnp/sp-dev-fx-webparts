import * as React from "react";
import {
  OverlayDrawer,
  DrawerHeader,
  DrawerHeaderTitle,
  DrawerBody,
  DrawerFooter,
  Button,
  Checkbox,
  Text,
} from "@fluentui/react-components";
import { Dismiss20Regular, Filter20Regular } from "@fluentui/react-icons";
import * as strings from "AuditUiStrings";
import type {
  Classification,
  IPermissionFilters,
  Risk,
} from "../../models/Audit";
import type { IFiltersDrawerProps } from "../../models/Components";
import { EMPTY_FILTERS } from "@spfx-permission-audit/audit-core";
import { DropdownField } from "../../controls/dropDownField";
import { useColumnFiltersDrawerStyles } from "../../styles/useColumnFiltersDrawerStyles";
import {
  classificationLabels,
  consentLabels,
  riskLabels,
} from "../StatusBadges/StatusBadges";

const classifications: readonly Classification[] = [
  "declared",
  "microsoftDefault",
  "notDeclared",
];
const risks: readonly Risk[] = ["high", "medium", "low"];

function toggle<T>(values: readonly T[], value: T, checked: boolean): T[] {
  return checked
    ? Array.from(new Set([...values, value]))
    : values.filter((item) => item !== value);
}

export function FiltersDrawer({
  open,
  filters,
  resources,
  onClose,
  onApply,
}: IFiltersDrawerProps): React.ReactElement {
  const styles = useColumnFiltersDrawerStyles();
  const [draft, setDraft] = React.useState(filters);
  React.useEffect(() => {
    if (open) setDraft(filters);
  }, [open, filters]);
  const update = (change: Partial<IPermissionFilters>): void =>
    setDraft((current) => ({ ...current, ...change }));
  return (
    <OverlayDrawer
      className={styles.drawer}
      position="end"
      open={open}
      onOpenChange={(_, data) => {
        if (!data.open) onClose();
      }}
    >
      <DrawerHeader>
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
            <Filter20Regular />
            {strings.Ui.Filters}
          </span>
        </DrawerHeaderTitle>
      </DrawerHeader>
      <DrawerBody className={styles.body}>
        <fieldset className={styles.block}>
          <legend>
            <Text weight="semibold">{strings.Ui.ColumnClassification}</Text>
          </legend>
          {classifications.map((value) => (
            <Checkbox
              key={value}
              label={classificationLabels[value]}
              checked={draft.classification.includes(value)}
              onChange={(_, data) =>
                update({
                  classification: toggle(
                    draft.classification,
                    value,
                    !!data.checked,
                  ),
                })
              }
            />
          ))}
        </fieldset>
        <fieldset className={styles.block}>
          <legend>
            <Text weight="semibold">{strings.Ui.ColumnRisk}</Text>
          </legend>
          {risks.map((value) => (
            <Checkbox
              key={value}
              label={riskLabels[value]}
              checked={draft.risk.includes(value)}
              onChange={(_, data) =>
                update({ risk: toggle(draft.risk, value, !!data.checked) })
              }
            />
          ))}
        </fieldset>
        <div className={styles.block}>
          <DropdownField
            label={strings.Ui.ColumnResource}
            value={draft.resource}
            options={[
              { value: "", text: strings.Ui.AllResources },
              ...resources.map((resource) => ({
                value: resource,
                text: resource,
              })),
            ]}
            onChange={(resource) => update({ resource })}
          />
          <DropdownField
            label={strings.Ui.ColumnConsent}
            value={draft.consent}
            options={[
              { value: "", text: strings.Ui.AnyConsent },
              { value: "allUsers", text: consentLabels.allUsers },
              { value: "someUsers", text: consentLabels.someUsers },
            ]}
            onChange={(consent) =>
              update({ consent: consent as IPermissionFilters["consent"] })
            }
          />
          <DropdownField
            label={strings.Ui.Usage}
            value={draft.usage}
            options={[
              { value: "", text: strings.Ui.AnyUsage },
              { value: "deployed", text: strings.Ui.UsageDeployed },
              { value: "notDeployed", text: strings.Ui.UsageNotDeployed },
              { value: "unused", text: strings.Ui.UsageUnused },
            ]}
            onChange={(usage) =>
              update({ usage: usage as IPermissionFilters["usage"] })
            }
          />
        </div>
      </DrawerBody>
      <DrawerFooter className={styles.footer}>
        <Button appearance="subtle" onClick={() => setDraft(EMPTY_FILTERS)}>
          {strings.Ui.ClearAll}
        </Button>
        <Button onClick={onClose}>{strings.Ui.Cancel}</Button>
        <Button
          appearance="primary"
          onClick={() => {
            onApply(draft);
            onClose();
          }}
        >
          {strings.Ui.Apply}
        </Button>
      </DrawerFooter>
    </OverlayDrawer>
  );
}
