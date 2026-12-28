import * as React from "react";
import { Button, Checkbox, mergeClasses } from "@fluentui/react-components";
import {
  ArrowSortDown16Regular,
  ArrowSortUp16Regular,
  ChevronDown16Regular,
  Filter16Regular,
  ReOrderDotsVertical16Regular,
} from "@fluentui/react-icons";

import type {
  IDetailsHeaderProps,
  IDetailsListHeaderComponentProps,
} from "../../models/DetailsList";
import {
  ColumnActionsMode,
  ColumnDragEndLocation,
  SelectionMode,
} from "../../models/DetailsList";
import { renderDetailsListContent } from "./DetailsListContent";
import { detailsListStrings as strings } from "./DetailsList.strings";

const COLUMN_RESIZE_KEYBOARD_STEP = 10;

export const DetailsListHeader = <T,>({
  columns,
  selectionMode,
  checkboxVisibility,
  isAllSelected,
  isPartiallySelected,
  onToggleSelectAll,
  showSelectionColumn,
  ariaLabelForSelectionColumn,
  ariaLabelForSelectAllCheckbox,
  gridTemplateColumns,
  style,
  classes,
  columnWidths,
  columnReorderOptions,
  draggedColumnIndexRef,
  columnDropLocationRef,
  isColumnDraggable,
  handleColumnDrop,
  resizeColumn,
  autoFitColumn,
  beginColumnResize,
  onColumnHeaderClick,
  onColumnHeaderContextMenu,
  onRenderDetailsHeader,
}: IDetailsListHeaderComponentProps<T>): React.ReactElement => {
  const headerProps: IDetailsHeaderProps<T> = {
    columns,
    selectionMode,
    checkboxVisibility,
    isAllSelected,
    isPartiallySelected,
    onToggleSelectAll,
  };

  const defaultRender = (
    renderProps: IDetailsHeaderProps<T>,
  ): React.ReactElement => (
    <div
      role="row"
      className={classes.headerRow}
      style={{ gridTemplateColumns, ...style }}
    >
      {showSelectionColumn && (
        <div
          role="columnheader"
          aria-colindex={1}
          aria-label={ariaLabelForSelectionColumn}
          className={classes.selectionCell}
        >
          {renderProps.selectionMode === SelectionMode.multiple && (
            <Checkbox
              checked={
                renderProps.isPartiallySelected
                  ? "mixed"
                  : renderProps.isAllSelected
              }
              aria-label={ariaLabelForSelectAllCheckbox}
              onChange={(event) => renderProps.onToggleSelectAll(event)}
            />
          )}
        </div>
      )}
      {renderProps.columns.map((column, columnIndex) => {
        const isActionable =
          column.columnActionsMode !== ColumnActionsMode.disabled;
        const isDraggable = isColumnDraggable(columnIndex);
        const ariaSort = column.isSorted
          ? column.isSortedDescending
            ? "descending"
            : "ascending"
          : "none";
        const headerContent = column.onRenderHeader
          ? column.onRenderHeader(column)
          : column.name;
        const sortLabel = column.isSortedDescending
          ? (column.sortDescendingAriaLabel ?? strings.sortedDescending)
          : (column.sortAscendingAriaLabel ?? strings.sortedAscending);

        return (
          <div
            key={column.key}
            role="columnheader"
            aria-colindex={columnIndex + (showSelectionColumn ? 2 : 1)}
            aria-sort={ariaSort}
            aria-label={column.ariaLabel ?? column.name}
            data-details-column-key={column.key}
            draggable={isDraggable}
            className={mergeClasses(classes.headerCell, column.headerClassName)}
            onContextMenu={(event) => {
              column.onColumnContextMenu?.(column, event);
              onColumnHeaderContextMenu?.(column, event);
            }}
            onDragStart={(event) => {
              draggedColumnIndexRef.current = columnIndex;
              columnDropLocationRef.current = ColumnDragEndLocation.outside;
              event.dataTransfer.effectAllowed = "move";
              event.dataTransfer.setData("text/plain", column.key);
              columnReorderOptions?.onColumnDragStart?.(true);
            }}
            onDragOver={(event) => {
              if (
                draggedColumnIndexRef.current !== undefined &&
                isColumnDraggable(columnIndex)
              ) {
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
              }
            }}
            onDrop={(event) => {
              event.preventDefault();
              handleColumnDrop(columnIndex);
            }}
            onDragEnd={() => {
              columnReorderOptions?.onColumnDragStart?.(false);
              columnReorderOptions?.onDragEnd?.(columnDropLocationRef.current);
              draggedColumnIndexRef.current = undefined;
              columnDropLocationRef.current = ColumnDragEndLocation.outside;
            }}
          >
            <Button
              disabled={!isActionable}
              className={classes.headerButton}
              title={
                column.isSorted ? `${column.name}, ${sortLabel}` : column.name
              }
              onClick={(event) => {
                column.onColumnClick?.(event, column);
                onColumnHeaderClick?.(event, column);
              }}
              onKeyDown={(event) => column.onColumnKeyDown?.(event, column)}
              appearance="transparent"
            >
              {isDraggable && (
                <ReOrderDotsVertical16Regular
                  aria-hidden
                  className={classes.headerIcon}
                />
              )}
              {column.icon}
              {!column.isIconOnly && (
                <span className={classes.headerLabel}>
                  {renderDetailsListContent(headerContent, classes.headerLabel)}
                </span>
              )}
              {(column.isSorted || column.showSortIconWhenUnsorted) &&
                (column.isSortedDescending ? (
                  <ArrowSortDown16Regular
                    aria-hidden={!column.sortDescendingAriaLabel}
                    aria-label={column.sortDescendingAriaLabel}
                    className={classes.headerIcon}
                  />
                ) : (
                  <ArrowSortUp16Regular
                    aria-hidden={
                      !(column.isSorted
                        ? column.sortAscendingAriaLabel
                        : column.sortableAriaLabel)
                    }
                    aria-label={
                      column.isSorted
                        ? column.sortAscendingAriaLabel
                        : column.sortableAriaLabel
                    }
                    className={classes.headerIcon}
                  />
                ))}
              {column.isFiltered && (
                <Filter16Regular
                  aria-label={column.filterAriaLabel}
                  className={classes.headerIcon}
                />
              )}
              {column.columnActionsMode === ColumnActionsMode.hasDropdown && (
                <ChevronDown16Regular className={classes.headerIcon} />
              )}
            </Button>
            {column.isResizable && (
              <Button
                aria-label={strings.resizeColumn.replace("{0}", column.name)}
                className={classes.resizeHandle}
                onClick={(event) => event.stopPropagation()}
                onDoubleClick={() => autoFitColumn(column, columnIndex)}
                onPointerDown={(event) =>
                  beginColumnResize(event, column, columnIndex)
                }
                onKeyDown={(event) => {
                  if (event.key === "ArrowLeft") {
                    event.preventDefault();
                    resizeColumn(
                      column,
                      columnIndex,
                      columnWidths[column.key] - COLUMN_RESIZE_KEYBOARD_STEP,
                    );
                  } else if (event.key === "ArrowRight") {
                    event.preventDefault();
                    resizeColumn(
                      column,
                      columnIndex,
                      columnWidths[column.key] + COLUMN_RESIZE_KEYBOARD_STEP,
                    );
                  } else if (event.key === "Home") {
                    event.preventDefault();
                    resizeColumn(column, columnIndex, column.minWidth);
                  } else if (
                    event.key === "End" &&
                    column.maxWidth !== undefined
                  ) {
                    event.preventDefault();
                    resizeColumn(column, columnIndex, column.maxWidth);
                  }
                }}
                appearance="transparent"
              />
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <>
      {onRenderDetailsHeader
        ? onRenderDetailsHeader(headerProps, defaultRender)
        : defaultRender(headerProps)}
    </>
  );
};
