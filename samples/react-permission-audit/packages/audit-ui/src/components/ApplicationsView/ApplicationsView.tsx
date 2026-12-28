import * as React from "react";
import { useAtom } from "jotai";
import {
  Badge,
  Caption1,
  TableCellLayout,
  Text,
  Tooltip,
} from "@fluentui/react-components";
import * as strings from "AuditUiStrings";
import type {
  IAppPackage,
  IAppRow,
} from "../../models/Audit";
import type { IApplicationsViewProps } from "../../models/Components";
import {
  applicationSearchAtom,
  applicationSortAtom,
} from "../../atoms/auditState";
import {
  createCsv,
  filterApps,
  getRequestedPermissions,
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
import { ApplicationDrawer } from "../ApplicationDrawer/ApplicationDrawer";

const listStyles: IDetailsListStyles = {
  grid: { flex: "1 1 0", minHeight: 0, height: "100%", maxHeight: "100%" },
};
const getKey = (item: IAppRow): string => item.key;

export function ApplicationsView({
  snapshot,
  loading,
  compact,
  formatDate,
  onRefresh,
  onOpenPermission,
  requestedApp,
  onRequestedAppHandled,
}: IApplicationsViewProps): React.ReactElement {
  const styles = useDirectoryPageStyles(compact);
  const list = useListStyles();
  const [search, setSearch] = useAtom(applicationSearchAtom);
  const [sort, setSort] = useAtom(applicationSortAtom);
  const debouncedSearch = useDebouncedValue(search, 200);
  const [selected, setSelected] = React.useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [details, setDetails] = React.useState<IAppPackage>();

  React.useEffect(() => {
    if (!requestedApp) return;
    setSelected(new Set([requestedApp.key]));
    setDetails(requestedApp);
    onRequestedAppHandled();
  }, [requestedApp, onRequestedAppHandled]);

  const rows = React.useMemo<IAppRow[]>(
    () =>
      snapshot.apps.map((app) => {
        const requested = getRequestedPermissions(app, snapshot.permissions);
        return {
          ...app,
          requestedCount: requested.length,
          pendingCount: requested.filter((item) => !item.granted).length,
        };
      }),
    [snapshot.apps, snapshot.permissions],
  );
  const items = React.useMemo(
    () => sortBy(filterApps(rows, debouncedSearch), sort),
    [rows, debouncedSearch, sort],
  );
  const selectedItem = items.find((item) => selected.has(item.key));
  const appByKey = React.useMemo(
    () => new Map(snapshot.apps.map((app) => [app.key, app])),
    [snapshot.apps],
  );
  const open = (row: IAppRow): void => setDetails(appByKey.get(row.key));

  const columns = React.useMemo<readonly IColumn<IAppRow>[]>(() => {
    const sorted = (
      key: keyof IAppRow & string,
    ): Partial<IColumn<IAppRow>> => ({
      isSorted: sort.field === key,
      isSortedDescending: sort.descending,
    });
    return [
      {
        key: "title",
        name: strings.Ui.ColumnApplication,
        minWidth: 220,
        currentWidth: 300,
        isResizable: true,
        isRowHeader: true,
        ...sorted("title"),
        onRender: (item) => (
          <TableCellLayout
            truncate
            description={item.fileName}
            className={list.cell}
          >
            <Text weight="semibold">{item.title}</Text>
          </TableCellLayout>
        ),
      },
      {
        key: "version",
        name: strings.Ui.Version,
        minWidth: 90,
        currentWidth: 100,
        isResizable: true,
        ...sorted("version"),
        onRender: (item) =>
          item.version ? (
            <span>{item.version}</span>
          ) : (
            <Caption1 className={list.muted}>—</Caption1>
          ),
      },
      {
        key: "deployed",
        name: strings.Ui.ColumnStatus,
        minWidth: 120,
        currentWidth: 150,
        isResizable: true,
        ...sorted("deployed"),
        onRender: (item) => (
          <Badge appearance="tint" color={item.deployed ? "success" : "subtle"}>
            {item.deployed ? strings.Ui.Deployed : strings.Ui.NotDeployed}
          </Badge>
        ),
      },
      {
        key: "requestedCount",
        name: strings.Ui.ColumnRequested,
        minWidth: 110,
        currentWidth: 120,
        isResizable: true,
        ...sorted("requestedCount"),
        onRender: (item) =>
          item.requestedCount ? (
            <Tooltip
              content={item.declarations
                .map((d) => `${d.resource}: ${d.scope}`)
                .join(", ")}
              relationship="description"
            >
              <span>{item.requestedCount}</span>
            </Tooltip>
          ) : (
            <Caption1 className={list.muted}>{strings.Ui.None}</Caption1>
          ),
      },
      {
        key: "pendingCount",
        name: strings.Ui.ColumnNotGranted,
        minWidth: 110,
        currentWidth: 130,
        isResizable: true,
        ...sorted("pendingCount"),
        onRender: (item) =>
          item.pendingCount ? (
            <Badge appearance="tint" color="warning">
              {item.pendingCount}
            </Badge>
          ) : (
            <Caption1 className={list.muted}>0</Caption1>
          ),
      },
      {
        key: "catalogUrl",
        name: strings.Ui.ColumnCatalog,
        minWidth: 160,
        currentWidth: 240,
        isResizable: true,
        ...sorted("catalogUrl"),
        onRender: (item) => (
          <Tooltip content={item.catalogUrl} relationship="description">
            <span className={list.truncate}>
              {item.catalogKind === "tenant"
                ? strings.Ui.TenantCatalog
                : item.catalogUrl}
            </span>
          </Tooltip>
        ),
      },
    ];
  }, [sort, list]);

  const exportCsv = (): void =>
    downloadCsv(
      `spfx-applications-${new Date().toISOString().slice(0, 10)}.csv`,
      createCsv(
        [
          strings.Ui.ColumnApplication,
          strings.Ui.ColumnFile,
          strings.Ui.Version,
          strings.Ui.ColumnStatus,
          strings.Ui.TenantWide,
          strings.Ui.ColumnCatalog,
          strings.Ui.RequestedPermissions,
          strings.Ui.ColumnNotGranted,
        ],
        items.map((row) => [
          row.title,
          row.fileName,
          row.version,
          row.deployed ? strings.Ui.Deployed : strings.Ui.NotDeployed,
          row.tenantWide ? strings.Ui.Yes : strings.Ui.No,
          row.catalogUrl,
          row.declarations.map((d) => `${d.resource}, ${d.scope}`).join("; "),
          row.pendingCount,
        ]),
      ),
    );

  return (
    <>
      <div
        className={styles.search}
        role="search"
        aria-label={strings.Ui.SearchApplications}
      >
        <SearchControl
          label={strings.Ui.SearchApplications}
          value={search}
          onChange={setSearch}
        />
      </div>
      <div className={styles.list}>
        <AuditToolbar
          label={strings.Ui.ApplicationsTab}
          compact={compact}
          loading={loading}
          viewLabel={strings.Ui.ViewPermissions}
          onView={selectedItem ? () => open(selectedItem) : undefined}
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
            if (selectedItems[0]) open(selectedItems[0]);
          }}
          onItemInvoked={(item) => {
            setSelected(new Set([item.key]));
            open(item);
          }}
          onColumnHeaderClick={(_, column) =>
            setSort({
              field: column.key as keyof IAppRow & string,
              descending: sort.field === column.key ? !sort.descending : false,
            })
          }
          enableVirtualization
          rowHeight={52}
          overscanCount={8}
          isLoading={loading && !items.length}
          enableShimmer={loading && !items.length}
          ariaLabelForGrid={strings.Ui.ApplicationsGrid}
          ariaRowCount={items.length + 1}
          emptyState={
            <EmptyState
              filtered={!!debouncedSearch.trim()}
              title={strings.Ui.NoApplicationsTitle}
              description={strings.Ui.NoApplicationsDescription}
              onClearFilters={() => setSearch("")}
            />
          }
        />
      </div>
      <ApplicationDrawer
        app={details}
        permissions={snapshot.permissions}
        formatDate={formatDate}
        onClose={() => setDetails(undefined)}
        onOpenPermission={(permission) => {
          setDetails(undefined);
          onOpenPermission(permission);
        }}
      />
    </>
  );
}
