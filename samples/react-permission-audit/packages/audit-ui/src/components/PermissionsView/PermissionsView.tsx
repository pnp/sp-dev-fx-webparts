import * as React from "react";
import { useAtom } from "jotai";
import {
  Button,
  Caption1,
  TableCellLayout,
  Text,
  Tooltip,
} from "@fluentui/react-components";
import {
  Dismiss16Regular,
  FilterDismiss20Regular,
} from "@fluentui/react-icons";
import * as strings from "AuditUiStrings";
import type {
  IPermissionFilters,
  IPermissionRow,
} from "../../models/Audit";
import {
  permissionFiltersAtom,
  permissionSearchAtom,
  permissionSortAtom,
} from "../../atoms/auditState";
import {
  EMPTY_FILTERS,
  PERMISSION_RANKS,
  countActiveFilters,
  createCsv,
  filterPermissions,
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
import { FiltersDrawer } from "../FiltersDrawer/FiltersDrawer";
import { PermissionDrawer } from "../PermissionDrawer/PermissionDrawer";
import {
  ClassificationBadge,
  ConsentBadge,
  RiskBadge,
  classificationLabels,
  consentLabels,
  riskLabels,
} from "../StatusBadges/StatusBadges";
import { SummaryCards } from "../SummaryCards/SummaryCards";
import { permissionCards } from "../SummaryCards/cardDefinitions";
import type {
  IFilterChipsOptions,
  IPermissionsViewProps,
} from "../../models/Components";

const listStyles: IDetailsListStyles = {
  grid: { flex: "1 1 0", minHeight: 0, height: "100%", maxHeight: "100%" },
};
const getKey = (item: IPermissionRow): string => item.key;

function filterChips(filters: IPermissionFilters): IFilterChipsOptions[] {
  return [
    ...filters.classification.map((value) => ({
      key: `c:${value}`,
      label: `${strings.Ui.ColumnClassification}: ${classificationLabels[value]}`,
      remove: {
        ...filters,
        classification: filters.classification.filter((item) => item !== value),
      },
    })),
    ...filters.risk.map((value) => ({
      key: `r:${value}`,
      label: `${strings.Ui.ColumnRisk}: ${riskLabels[value]}`,
      remove: {
        ...filters,
        risk: filters.risk.filter((item) => item !== value),
      },
    })),
    ...(filters.resource
      ? [
          {
            key: "resource",
            label: `${strings.Ui.ColumnResource}: ${filters.resource}`,
            remove: { ...filters, resource: "" },
          },
        ]
      : []),
    ...(filters.consent
      ? [
          {
            key: "consent",
            label: `${strings.Ui.ColumnConsent}: ${consentLabels[filters.consent]}`,
            remove: { ...filters, consent: "" as const },
          },
        ]
      : []),
    ...(filters.usage
      ? [
          {
            key: "usage",
            label: `${strings.Ui.Usage}: ${{ deployed: strings.Ui.UsageDeployed, notDeployed: strings.Ui.UsageNotDeployed, unused: strings.Ui.UsageUnused }[filters.usage]}`,
            remove: { ...filters, usage: "" as const },
          },
        ]
      : []),
  ];
}

export function PermissionsView({
  snapshot,
  loading,
  compact,
  onRefresh,
  onOpenApp,
  onOpenFunctionApp,
  requestedPermission,
  onRequestedPermissionHandled,
}: IPermissionsViewProps): React.ReactElement {
  const styles = useDirectoryPageStyles(compact);
  const list = useListStyles();
  const [search, setSearch] = useAtom(permissionSearchAtom);
  const [filters, setFilters] = useAtom(permissionFiltersAtom);
  const [sort, setSort] = useAtom(permissionSortAtom);
  const debouncedSearch = useDebouncedValue(search, 200);
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const [selected, setSelected] = React.useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [details, setDetails] = React.useState<IPermissionRow>();

  React.useEffect(() => {
    if (!requestedPermission) return;
    setSelected(new Set([requestedPermission.key]));
    setDetails(requestedPermission);
    onRequestedPermissionHandled();
  }, [requestedPermission, onRequestedPermissionHandled]);

  const items = React.useMemo(
    () =>
      sortBy(
        filterPermissions(snapshot.permissions, debouncedSearch, filters),
        sort,
        PERMISSION_RANKS,
      ),
    [snapshot.permissions, debouncedSearch, filters, sort],
  );
  const resources = React.useMemo(
    () =>
      Array.from(new Set(snapshot.permissions.map((row) => row.resource))).sort(
        (a, b) => a.localeCompare(b),
      ),
    [snapshot.permissions],
  );
  const selectedItem = items.find((item) => selected.has(item.key));
  const filtered = !!debouncedSearch.trim() || countActiveFilters(filters) > 0;
  const clearFilters = (): void => {
    setSearch("");
    setFilters(EMPTY_FILTERS);
  };

  const columns = React.useMemo<readonly IColumn<IPermissionRow>[]>(() => {
    const sorted = (
      key: keyof IPermissionRow & string,
    ): Partial<IColumn<IPermissionRow>> => ({
      isSorted: sort.field === key,
      isSortedDescending: sort.descending,
    });
    return [
      {
        key: "scope",
        name: strings.Ui.ColumnPermission,
        minWidth: 200,
        currentWidth: 280,
        isResizable: true,
        isRowHeader: true,
        ...sorted("scope"),
        onRender: (item) => (
          <TableCellLayout
            truncate
            description={item.scopeDisplayName}
            className={list.cell}
          >
            <Text weight="semibold">{item.scope}</Text>
          </TableCellLayout>
        ),
      },
      {
        key: "resource",
        name: strings.Ui.ColumnResource,
        minWidth: 160,
        currentWidth: 220,
        isResizable: true,
        ...sorted("resource"),
        onRender: (item) => (
          <Tooltip
            content={item.resourceAppId || item.resource}
            relationship="description"
          >
            <span className={list.truncate}>{item.resource}</span>
          </Tooltip>
        ),
      },
      {
        key: "classification",
        name: strings.Ui.ColumnClassification,
        minWidth: 150,
        currentWidth: 180,
        isResizable: true,
        isFiltered: filters.classification.length > 0,
        ...sorted("classification"),
        onRender: (item) => <ClassificationBadge value={item.classification} />,
      },
      {
        key: "risk",
        name: strings.Ui.ColumnRisk,
        minWidth: 100,
        currentWidth: 110,
        isResizable: true,
        isFiltered: filters.risk.length > 0,
        ...sorted("risk"),
        onRender: (item) => <RiskBadge value={item.risk} />,
      },
      {
        key: "deployedAppCount",
        name: strings.Ui.ColumnApps,
        minWidth: 120,
        currentWidth: 150,
        isResizable: true,
        isFiltered: !!filters.usage,
        ...sorted("deployedAppCount"),
        onRender: (item) =>
          item.apps.length ? (
            <Tooltip
              content={item.apps.map((app) => app.title).join(", ")}
              relationship="description"
            >
              <span className={list.truncate}>
                {strings.Ui.AppsCount.replace(
                  "{0}",
                  String(item.apps.length),
                ).replace("{1}", String(item.deployedAppCount))}
              </span>
            </Tooltip>
          ) : (
            <Caption1 className={list.muted}>{strings.Ui.NoApps}</Caption1>
          ),
      },
      {
        key: "consent",
        name: strings.Ui.ColumnConsent,
        minWidth: 130,
        currentWidth: 150,
        isResizable: true,
        isFiltered: !!filters.consent,
        ...sorted("consent"),
        onRender: (item) => (
          <ConsentBadge
            value={item.consent}
            userCount={item.userConsentCount}
          />
        ),
      },
    ];
  }, [sort, filters, list]);

  const exportCsv = (): void =>
    downloadCsv(
      `spfx-permissions-${new Date().toISOString().slice(0, 10)}.csv`,
      createCsv(
        [
          strings.Ui.ColumnPermission,
          strings.Ui.Description,
          strings.Ui.ColumnResource,
          strings.Ui.ResourceAppId,
          strings.Ui.ColumnClassification,
          strings.Ui.ColumnRisk,
          strings.Ui.ColumnConsent,
          strings.Ui.ColumnApps,
          strings.Ui.Deployed,
          strings.Ui.GrantIds,
        ],
        items.map((row) => [
          row.scope,
          row.scopeDisplayName ?? "",
          row.resource,
          row.resourceAppId,
          classificationLabels[row.classification],
          riskLabels[row.risk],
          row.consent === "allUsers"
            ? consentLabels.allUsers
            : `${consentLabels.someUsers} (${row.userConsentCount})`,
          row.apps.map((app) => `${app.title} (${app.fileName})`).join("; "),
          row.deployedAppCount,
          row.grantIds.join("; "),
        ]),
      ),
    );

  const chips = filterChips(filters);
  return (
    <>
      <SummaryCards
        label={strings.Ui.Summary}
        cards={permissionCards}
        rows={snapshot.permissions}
        filter={filters}
        emptyFilter={EMPTY_FILTERS}
        onFilter={setFilters}
      />
      <div
        className={styles.search}
        role="search"
        aria-label={strings.Ui.SearchPermissions}
      >
        <SearchControl
          label={strings.Ui.SearchPermissions}
          value={search}
          onChange={setSearch}
        />
      </div>
      <div className={styles.list}>
        <AuditToolbar
          label={strings.Ui.PermissionsTab}
          compact={compact}
          loading={loading}
          viewLabel={strings.Ui.ViewApplications}
          onView={selectedItem ? () => setDetails(selectedItem) : undefined}
          filterCount={countActiveFilters(filters)}
          onFilters={() => setFiltersOpen(true)}
          onRefresh={onRefresh}
          onExport={items.length ? exportCsv : undefined}
        />
        <div className={styles.chips}>
          <Caption1 className={list.muted} aria-live="polite">
            {strings.Ui.ResultCount.replace(
              "{0}",
              items.length.toLocaleString(),
            ).replace("{1}", snapshot.permissions.length.toLocaleString())}
          </Caption1>
          {chips.map((chip) => (
            <span className={styles.chip} key={chip.key}>
              {chip.label}
              <Button
                size="small"
                appearance="subtle"
                icon={<Dismiss16Regular />}
                aria-label={`${strings.Ui.RemoveFilter} ${chip.label}`}
                onClick={() => setFilters(chip.remove)}
              />
            </span>
          ))}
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
            setSelected(new Set([item.key]));
            setDetails(item);
          }}
          onColumnHeaderClick={(_, column) =>
            setSort({
              field: column.key as keyof IPermissionRow & string,
              descending: sort.field === column.key ? !sort.descending : false,
            })
          }
          enableVirtualization
          rowHeight={52}
          overscanCount={8}
          isLoading={loading && !items.length}
          enableShimmer={loading && !items.length}
          ariaLabelForGrid={strings.Ui.PermissionsGrid}
          ariaRowCount={items.length + 1}
          emptyState={
            <EmptyState
              filtered={filtered}
              title={strings.Ui.NoPermissionsTitle}
              description={strings.Ui.NoPermissionsDescription}
              onClearFilters={clearFilters}
            />
          }
        />
      </div>
      <FiltersDrawer
        open={filtersOpen}
        filters={filters}
        resources={resources}
        onClose={() => setFiltersOpen(false)}
        onApply={setFilters}
      />
      <PermissionDrawer
        permission={details}
        principal={snapshot.principal}
        functionApps={
          snapshot.functionApps?.error ? undefined : snapshot.functionApps?.apps
        }
        onClose={() => setDetails(undefined)}
        onOpenApp={(app) => {
          setDetails(undefined);
          onOpenApp(app);
        }}
        onOpenFunctionApp={(app) => {
          setDetails(undefined);
          onOpenFunctionApp(app);
        }}
      />
    </>
  );
}
