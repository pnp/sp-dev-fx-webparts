import * as React from "react";
import type { IAuditDataSource } from "../models/Audit";
import { AuditAccessError } from "@spfx-permission-audit/audit-services";
import { errorMessage, logError } from "./useLogging";
import type { IAdminAccessState } from "../models/Hooks";

export function useAdminAccess(
  dataSource: IAuditDataSource,
): IAdminAccessState {
  const [attempt, setAttempt] = React.useState(0);
  const [state, setState] = React.useState<Omit<IAdminAccessState, "reload">>({
    loading: true,
    denied: false,
  });
  React.useEffect(() => {
    let active = true;
    setState({ loading: true, denied: false });
    dataSource.checkAccess().then(
      (access) => {
        if (active)
          setState({ access, loading: false, denied: !access.allowed });
      },
      (error: unknown) => {
        logError("Access", error);
        if (active)
          setState({
            loading: false,
            denied: error instanceof AuditAccessError,
            error: errorMessage(error),
          });
      },
    );
    return () => {
      active = false;
    };
  }, [dataSource, attempt]);
  const reload = React.useCallback(() => setAttempt((value) => value + 1), []);
  return { ...state, reload };
}
