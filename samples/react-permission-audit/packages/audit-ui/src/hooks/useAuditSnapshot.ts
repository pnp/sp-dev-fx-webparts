import * as React from "react";
import type { IAuditDataSource, IAuditSnapshot } from "../models/Audit";
import { errorMessage, logError } from "./useLogging";
import type { IAuditSnapshotState } from "../models/Hooks";

export function useAuditSnapshot(
  dataSource: IAuditDataSource,
): IAuditSnapshotState {
  const [attempt, setAttempt] = React.useState(0);
  const [snapshot, setSnapshot] = React.useState<IAuditSnapshot>();
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string>();
  React.useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(undefined);
    dataSource.loadSnapshot(controller.signal).then(
      (result) => {
        if (controller.signal.aborted) return;
        setSnapshot(result);
        setLoading(false);
      },
      (failure: unknown) => {
        if (controller.signal.aborted) return;
        logError("Snapshot", failure);
        setError(errorMessage(failure));
        setLoading(false);
      },
    );
    return () => controller.abort();
  }, [dataSource, attempt]);
  const refresh = React.useCallback(() => setAttempt((value) => value + 1), []);
  return { snapshot, loading, error, refresh };
}
