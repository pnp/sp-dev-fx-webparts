import * as React from "react";
import { Skeleton, SkeletonItem } from "@fluentui/react-components";
import * as strings from "AuditUiStrings";
import type { ILoadingSkeletonProps } from "../../models/Ui";
import { useLoadingSkeletonStyles } from "../../styles/useLoadingSkeletonStyles";

export function DirectoryLoadingSkeleton(): React.ReactElement {
  const styles = useLoadingSkeletonStyles();
  return (
    <Skeleton
      className={styles.pendingGrid}
      aria-label={strings.Ui.Loading}
      animation="wave"
    >
      <div aria-hidden="true">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className={styles.previewRow}>
            <SkeletonItem size={16} />
            <SkeletonItem size={16} />
            <SkeletonItem size={16} />
          </div>
        ))}
      </div>
    </Skeleton>
  );
}

export function WorkspaceLoadingSkeleton({
  layout,
}: ILoadingSkeletonProps): React.ReactElement {
  const styles = useLoadingSkeletonStyles(layout);
  return (
    <Skeleton
      aria-label={strings.Ui.Loading}
      animation="wave"
      className={styles.root}
    >
      <div className={styles.sidebar} aria-hidden="true">
        <SkeletonItem size={20} />
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className={styles.header}>
            <SkeletonItem shape="circle" size={24} />
            <SkeletonItem size={16} />
          </div>
        ))}
      </div>
      <div className={styles.workspace} aria-hidden="true">
        <div className={styles.header}>
          <SkeletonItem shape="square" size={32} />
          <div className={styles.heading}>
            <SkeletonItem size={24} />
            <SkeletonItem size={12} />
          </div>
        </div>
        <div className={styles.heading}>
          <SkeletonItem size={24} />
          <SkeletonItem size={12} />
        </div>
        <SkeletonItem className={styles.search} size={32} />
        <div>
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className={styles.previewRow}>
              <SkeletonItem size={16} />
              <SkeletonItem size={16} />
              <SkeletonItem size={16} />
            </div>
          ))}
        </div>
      </div>
    </Skeleton>
  );
}
