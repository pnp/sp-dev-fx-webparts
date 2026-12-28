import * as React from "react";
import {
  Toolbar,
  ToolbarButton,
  Tooltip,
  Badge,
  Button,
  Image,
} from "@fluentui/react-components";
import {
  Filter20Regular,
  ArrowClockwise20Regular,
  PanelRightContract20Regular,
} from "@fluentui/react-icons";
import * as strings from "AuditUiStrings";
import { useListToolbarStyles } from "../../styles/useListToolbarStyles";
import { excelIcon } from "../../assets/excelIcon";
import type { IAuditToolbarProps } from "../../models/Components";

export function AuditToolbar(props: IAuditToolbarProps): React.ReactElement {
  const styles = useListToolbarStyles();
  return (
    <Toolbar className={styles.root} aria-label={props.label}>
      <Tooltip content={props.viewLabel} relationship="label">
        <ToolbarButton
          appearance="subtle"
          aria-label={props.viewLabel}
          icon={<PanelRightContract20Regular />}
          disabled={props.loading || !props.onView}
          onClick={props.onView}
        >
          {!props.compact && <span aria-hidden="true">{props.viewLabel}</span>}
        </ToolbarButton>
      </Tooltip>
      <div className={styles.actions}>
        {props.onFilters && (
          <Tooltip content={strings.Ui.Filters} relationship="label">
            <Button
              shape="circular"
              aria-label={`${strings.Ui.Filters} (${props.filterCount ?? 0})`}
              icon={<Filter20Regular />}
              onClick={props.onFilters}
            >
              {!props.compact && (
                <span aria-hidden="true">{strings.Ui.Filters}</span>
              )}
              {!!props.filterCount && (
                <Badge
                  className={styles.count}
                  size="medium"
                  appearance="filled"
                  aria-hidden
                >
                  {props.filterCount}
                </Badge>
              )}
            </Button>
          </Tooltip>
        )}
        <Tooltip content={strings.Ui.Refresh} relationship="label">
          <Button
            shape="circular"
            aria-label={strings.Ui.Refresh}
            disabled={props.loading}
            icon={<ArrowClockwise20Regular />}
            onClick={props.onRefresh}
          >
            {!props.compact && (
              <span aria-hidden="true">{strings.Ui.Refresh}</span>
            )}
          </Button>
        </Tooltip>
        <Tooltip
          content={strings.Ui.ExportDescription}
          relationship="description"
        >
          <Button
            shape="circular"
            icon={
              <Image
                src={excelIcon}
                alt=""
                aria-hidden="true"
                className={styles.exportIcon}
              />
            }
            aria-label={strings.Ui.ExportCsv}
            onClick={props.onExport}
            disabled={props.loading || !props.onExport}
          >
            {!props.compact && (
              <span aria-hidden="true">{strings.Ui.Export}</span>
            )}
          </Button>
        </Tooltip>
      </div>
    </Toolbar>
  );
}
