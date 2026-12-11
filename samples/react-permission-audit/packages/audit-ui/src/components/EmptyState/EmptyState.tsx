import * as React from "react";
import { Body1, Button, Subtitle2 } from "@fluentui/react-components";
import {
  FilterDismiss20Regular,
  SearchInfo24Regular,
} from "@fluentui/react-icons";
import * as strings from "AuditUiStrings";
import { useDirectoryEmptyStateStyles } from "../../styles/useDirectoryEmptyStateStyles";
import type { IEmptyStateProps } from "../../models/Components";

export function EmptyState({
  filtered,
  title,
  description,
  onClearFilters,
}: IEmptyStateProps): React.ReactElement {
  const styles = useDirectoryEmptyStateStyles();
  return (
    <div className={styles.root} role="status">
      <span className={styles.icon} aria-hidden="true">
        <SearchInfo24Regular />
      </span>
      <Subtitle2 as="h3" className={styles.title}>
        {filtered ? strings.Ui.NoMatchesTitle : title}
      </Subtitle2>
      <Body1 className={styles.description}>
        {filtered ? strings.Ui.NoMatchesDescription : description}
      </Body1>
      {filtered && (
        <Button icon={<FilterDismiss20Regular />} onClick={onClearFilters}>
          {strings.Ui.ClearFilters}
        </Button>
      )}
    </div>
  );
}
