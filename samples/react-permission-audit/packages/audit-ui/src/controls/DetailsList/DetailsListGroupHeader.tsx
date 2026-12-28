import * as React from "react";
import {
  ChevronDown16Regular,
  ChevronRight16Regular,
} from "@fluentui/react-icons";
import { Button, Text } from "@fluentui/react-components";

import type {
  IDetailsGroupHeaderProps,
  IDetailsListGroupHeaderComponentProps,
} from "../../models/DetailsList";

export const DetailsListGroupHeader = <T,>({
  entry,
  entryIndex,
  isCollapsed,
  onToggle,
  isHeaderVisible,
  shouldVirtualize,
  entryTop,
  groupHeaderHeight,
  gridTemplateColumns,
  classes,
  style,
  onRenderGroupHeader,
}: IDetailsListGroupHeaderComponentProps<T>): React.ReactElement => {
  const groupProps: IDetailsGroupHeaderProps<T> = {
    group: entry.group,
    isCollapsed,
    onToggle,
  };
  const defaultRender = (
    renderProps: IDetailsGroupHeaderProps<T>,
  ): React.ReactElement => (
    <div
      role="row"
      aria-rowindex={entryIndex + (isHeaderVisible ? 2 : 1)}
      className={classes.groupHeader}
      style={{
        gridTemplateColumns,
        minHeight: groupHeaderHeight,
        height: groupHeaderHeight,
        ...style,
        ...(shouldVirtualize
          ? {
              position: "absolute",
              top: entryTop,
              right: 0,
              left: 0,
            }
          : {}),
      }}
    >
      <Button
        role="gridcell"
        aria-expanded={!renderProps.isCollapsed}
        className={classes.groupButton}
        style={{ gridColumn: "1 / -1" }}
        onClick={renderProps.onToggle}
        appearance="transparent"
      >
        {Array.from({ length: renderProps.group.level ?? 0 }, (_, level) => (
          <span key={level} aria-hidden className={classes.groupIndent} />
        ))}
        {renderProps.isCollapsed ? (
          <ChevronRight16Regular />
        ) : (
          <ChevronDown16Regular />
        )}
        <Text weight="semibold" truncate>
          {renderProps.group.name}
        </Text>
        <span>({renderProps.group.count})</span>
      </Button>
    </div>
  );

  return (
    <>
      {onRenderGroupHeader
        ? onRenderGroupHeader(groupProps, defaultRender)
        : defaultRender(groupProps)}
    </>
  );
};
