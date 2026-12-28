import * as React from "react";
import { useAtom } from "jotai";
import {
  Button,
  Caption1,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  MessageBarTitle,
  TableCellLayout,
  Text,
  Tooltip,
} from "@fluentui/react-components";
import {
  ArrowClockwise20Regular,
  Dismiss16Regular,
  FilterDismiss20Regular,
} from "@fluentui/react-icons";
import * as strings from "AuditUiStrings";
import type {
  IFunctionAppRow,
} from "../../models/Audit";
import type { IFunctionAppsViewProps } from "../../models/Components";
import {
  functionSearchAtom,
  functionSortAtom,
  functionStatusAtom,
} from "../../atoms/auditState";
import {
  FUNCTION_RANKS,
  classifyAzureScanFailure,
  createCsv,
  filterFunctionApps,
  sortBy,
} from "@spfx-permission-audit/audit-core";
import { downloadCsv } from "../../utils/downloadCsv";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useDirectoryPageStyles } from "../../styles/useDirectoryPageStyles";
import { useListStyles } from "../../styles/useListStyles";
import { SearchControl } from "../../controls/SearchControl/SearchControl";
import {
  CheckboxVisibility,
  DetailsList,
  DetailsListLayoutMode,
  SelectionMode,
  type IColumn,
  type IDetailsListStyles,
} from "../../controls/DetailsList";
import { AuditToolbar } from "../AuditToolbar/AuditToolbar";
import { EmptyState } from "../EmptyState/EmptyState";
import { SummaryCards } from "../SummaryCards/SummaryCards";
import { functionAppCards } from "../SummaryCards/cardDefinitions";
import { FunctionAppDrawer } from "../FunctionAppDrawer/FunctionAppDrawer";
import {
  FunctionStateBadge,
  FunctionStatusBadge,
  SpfxClientBadge,
  functionStatusLabels,
  spfxClientLabels,
} from "../StatusBadges/StatusBadges";

const listStyles: IDetailsListStyles = {
  grid: { flex: "1 1 0", minHeight: 0, height: "100%", maxHeight: "100%" },
};
const getKey = (item: IFunctionAppRow): string => item.id;
const NO_APPS: readonly IFunctionAppRow[] = [];

// Permission-approval guidance is only correct for consent/admin failures.
// Host popup blocks, cancellations and network errors get their own message
// so the UI never advises granting roles for a failure that is not a
// permissions problem.
const azureScanFailureGuidance = (error: string | undefined): string => {
  switch (classifyAzureScanFailure(error)) {
    case "host_sign_in":
      return strings.Ui.FunctionScanHostSignInGuidance;
    case "sign_in_cancelled":
      return strings.Ui.FunctionScanCancelledGuidance;
    case "admin_consent":
      return strings.Ui.FunctionScanErrorGuidance;
    case "network":
      return strings.Ui.FunctionScanNetworkGuidance;
    default:
      return strings.Ui.FunctionScanErrorGuidance;
  }
};

const apiScopes = (row: IFunctionAppRow): string =>
  row.apis
    .map(
      (api) =>
        `${api.displayName}: ${api.permissions.map((p) => p.scope).join(", ")}`,
    )
    .join("; ");

export function FunctionAppsView({
  scan,
  spfxAppId,
  loading,
  compact,
  onRefresh,
  onOpenPermission,
  requestedApp,
  onRequestedAppHandled,
}: IFunctionAppsViewProps): React.ReactElement {
  const styles = useDirectoryPageStyles(compact);
  const list = useListStyles();
  const [search, setSearch] = useAtom(functionSearchAtom);
  const [status, setStatus] = useAtom(functionStatusAtom);
  const [sort, setSort] = useAtom(functionSortAtom);
  const debouncedSearch = useDebouncedValue(search, 200);
  const [selected, setSelected] = React.useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [details, setDetails] = React.useState<IFunctionAppRow>();

  React.useEffect(() => {
    if (!requestedApp) return;
    setSelected(new Set([requestedApp.id]));
    setDetails(requestedApp);
    onRequestedAppHandled();
  }, [requestedApp, onRequestedAppHandled]);

  const rows = scan?.apps ?? NO_APPS;
  const items = React.useMemo(
    () =>
      sortBy(
        filterFunctionApps(rows, debouncedSearch, status),
        sort,
        FUNCTION_RANKS,
      ),
    [rows, debouncedSearch, status, sort],
  );
  const selectedItem = items.find((item) => selected.has(item.id));
  const filtered = !!debouncedSearch.trim() || !!status;
  const clearFilters = (): void => {
    setSearch("");
    setStatus("");
  };

  const columns = React.useMemo<readonly IColumn<IFunctionAppRow>[]>(() => {
    const sorted = (
      key: keyof IFunctionAppRow & string,
    ): Partial<IColumn<IFunctionAppRow>> => ({
      isSorted: sort.field === key,
      isSortedDescending: sort.descending,
    });
    return [
      {
        key: "name",
        name: strings.Ui.ColumnFunctionApp,
        minWidth: 200,
        currentWidth: 260,
        isResizable: true,
        isRowHeader: true,
        ...sorted("name"),
        onRender: (item) => (
          <TableCellLayout
            truncate
            description={
              item.isSlot
                ? `${strings.Ui.DeploymentSlot} · ${item.resourceGroup}`
                : item.resourceGroup
            }
            className={list.cell}
          >
            <Text weight="semibold">{item.name}</Text>
          </TableCellLayout>
        ),
      },
      {
        key: "apiNames",
        name: strings.Ui.ColumnSpfxApi,
        minWidth: 160,
        currentWidth: 220,
        isResizable: true,
        ...sorted("apiNames"),
        onRender: (item) =>
          item.apis.length ? (
            <Tooltip content={apiScopes(item)} relationship="description">
              <span className={list.truncate}>{item.apiNames}</span>
            </Tooltip>
          ) : (
            <Caption1 className={list.muted}>{strings.Ui.None}</Caption1>
          ),
      },
      {
        key: "status",
        name: strings.Ui.ColumnSpfxCheck,
        minWidth: 130,
        currentWidth: 150,
        isResizable: true,
        isFiltered: !!status,
        ...sorted("status"),
        onRender: (item) => <FunctionStatusBadge value={item.status} />,
      },
      {
        key: "state",
        name: strings.Ui.ColumnState,
        minWidth: 90,
        currentWidth: 100,
        isResizable: true,
        ...sorted("state"),
        onRender: (item) => <FunctionStateBadge state={item.state} />,
      },
      {
        key: "spfxClient",
        name: strings.Ui.ColumnSpfxClient,
        minWidth: 110,
        currentWidth: 130,
        isResizable: true,
        ...sorted("spfxClient"),
        onRender: (item) => <SpfxClientBadge value={item.spfxClient} />,
      },
      {
        key: "sharePointCors",
        name: strings.Ui.ColumnSharePointCors,
        minWidth: 110,
        currentWidth: 130,
        isResizable: true,
        ...sorted("sharePointCors"),
        onRender: (item) =>
          item.sharePointCors ? (
            <span>{strings.Ui.Yes}</span>
          ) : (
            <Caption1 className={list.muted}>{strings.Ui.No}</Caption1>
          ),
      },
      {
        key: "subscription",
        name: strings.Ui.ColumnSubscription,
        minWidth: 140,
        currentWidth: 200,
        isResizable: true,
        ...sorted("subscription"),
        onRender: (item) => (
          <Tooltip content={item.subscriptionId} relationship="description">
            <span className={list.truncate}>{item.subscription}</span>
          </Tooltip>
        ),
      },
    ];
  }, [sort, status, list]);

  if (!scan || scan.error)
    return (
      <MessageBar
        intent={scan ? "error" : "info"}
        layout="multiline"
        className={styles.feedback}
      >
        <MessageBarBody>
          <MessageBarTitle>
            {scan
              ? strings.Ui.FunctionScanErrorTitle
              : strings.Ui.FunctionScanOffTitle}
          </MessageBarTitle>
          {scan
            ? `${azureScanFailureGuidance(scan.error)} (${scan.error})`
            : strings.Ui.FunctionScanOffDescription}
        </MessageBarBody>
        {scan && (
          <MessageBarActions>
            <Button
              size="small"
              icon={<ArrowClockwise20Regular />}
              disabled={loading}
              onClick={onRefresh}
            >
              {strings.Ui.Retry}
            </Button>
          </MessageBarActions>
        )}
      </MessageBar>
    );

  const exportCsv = (): void =>
    downloadCsv(
      `spfx-function-apps-${new Date().toISOString().slice(0, 10)}.csv`,
      createCsv(
        [
          strings.Ui.ColumnFunctionApp,
          strings.Ui.ResourceGroup,
          strings.Ui.ColumnSubscription,
          strings.Ui.ColumnState,
          strings.Ui.ColumnSpfxCheck,
          strings.Ui.ColumnSpfxApi,
          strings.Ui.ColumnSpfxClient,
          strings.Ui.ColumnSharePointCors,
          strings.Ui.ClientId,
          strings.Ui.AllowedAudiences,
          strings.Ui.AllowedClientApplications,
          strings.Ui.CorsAllowedOrigins,
          strings.Ui.HostNames,
          strings.Ui.ResourceId,
        ],
        items.map((row) => [
          row.name,
          row.resourceGroup,
          row.subscription,
          row.state,
          functionStatusLabels[row.status],
          apiScopes(row),
          spfxClientLabels[row.spfxClient],
          row.sharePointCors ? strings.Ui.Yes : strings.Ui.No,
          row.clientId,
          row.audiences.join("; "),
          row.allowedApplications.join("; "),
          row.corsOrigins.join("; "),
          row.hostNames.join("; "),
          row.id,
        ]),
      ),
    );

  return (
    <>
      <SummaryCards
        label={strings.Ui.FunctionSummary}
        cards={functionAppCards}
        rows={rows}
        filter={status}
        emptyFilter=""
        onFilter={setStatus}
      />
      <div
        className={styles.search}
        role="search"
        aria-label={strings.Ui.SearchFunctionApps}
      >
        <SearchControl
          label={strings.Ui.SearchFunctionApps}
          value={search}
          onChange={setSearch}
        />
      </div>
      <div className={styles.list}>
        <AuditToolbar
          label={strings.Ui.FunctionsTab}
          compact={compact}
          loading={loading}
          viewLabel={strings.Ui.ViewFunctionApp}
          onView={selectedItem ? () => setDetails(selectedItem) : undefined}
          onRefresh={onRefresh}
          onExport={items.length ? exportCsv : undefined}
        />
        <div className={styles.chips}>
          <Caption1 className={list.muted} aria-live="polite">
            {strings.Ui.ResultCount.replace(
              "{0}",
              items.length.toLocaleString(),
            ).replace("{1}", rows.length.toLocaleString())}
          </Caption1>
          {status && (
            <span className={styles.chip}>
              {`${strings.Ui.ColumnSpfxCheck}: ${functionStatusLabels[status]}`}
              <Button
                size="small"
                appearance="subtle"
                icon={<Dismiss16Regular />}
                aria-label={`${strings.Ui.RemoveFilter} ${strings.Ui.ColumnSpfxCheck}: ${functionStatusLabels[status]}`}
                onClick={() => setStatus("")}
              />
            </span>
          )}
          {filtered && (
            <Button
              appearance="subtle"
              size="small"
              icon={<FilterDismiss20Regular />}
              onClick={clearFilters}
            >
              {strings.Ui.ClearFilters}
            </Button>
          )}
        </div>
        <DetailsList
          className={list.root}
          styles={listStyles}
          items={items}
          columns={columns}
          getKey={getKey}
          layoutMode={DetailsListLayoutMode.fixedColumns}
          selectionMode={SelectionMode.single}
          checkboxVisibility={CheckboxVisibility.always}
          selectedKeys={selected}
          selectionPreservedOnEmptyClick
          onSelectionChanged={({ selectedItems }) => {
            setSelected(new Set(selectedItems.map(getKey)));
            if (selectedItems[0]) setDetails(selectedItems[0]);
          }}
          onItemInvoked={(item) => {
            setSelected(new Set([item.id]));
            setDetails(item);
          }}
          onColumnHeaderClick={(_, column) =>
            setSort({
              field: column.key as keyof IFunctionAppRow & string,
              descending: sort.field === column.key ? !sort.descending : false,
            })
          }
          enableVirtualization
          rowHeight={52}
          overscanCount={8}
          isLoading={loading && !items.length}
          enableShimmer={loading && !items.length}
          ariaLabelForGrid={strings.Ui.FunctionsGrid}
          ariaRowCount={items.length + 1}
          emptyState={
            <EmptyState
              filtered={filtered}
              title={strings.Ui.NoFunctionAppsTitle}
              description={strings.Ui.NoFunctionAppsDescription}
              onClearFilters={clearFilters}
            />
          }
        />
      </div>
      <FunctionAppDrawer
        app={details}
        spfxAppId={spfxAppId}
        onClose={() => setDetails(undefined)}
        onOpenPermission={(permission) => {
          setDetails(undefined);
          onOpenPermission(permission);
        }}
      />
    </>
  );
}
