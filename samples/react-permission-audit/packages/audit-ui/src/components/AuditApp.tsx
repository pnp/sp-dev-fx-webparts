import * as React from "react";
import { Provider } from "jotai";
import { ErrorBoundary } from "react-error-boundary";
import {
  FluentProvider,
  IdPrefixProvider,
  type Theme,
} from "@fluentui/react-components";
import { useSPFxTheme } from "@spteck/spfx-react-controls/spfx";
import type { IAuditAppProps } from "../models/Ui";
import type { IAuditInitialState } from "../models/State";
import { errorMessage, logError } from "../hooks/useLogging";
import { WorkspaceLoadingSkeleton } from "./LoadingSkeleton/LoadingSkeleton";
import { WorkspaceStateCard } from "./WorkspaceStateCard/WorkspaceStateCard";
import { AuditWorkspace } from "./AuditWorkspace/AuditWorkspace";
import { AuditOverviewSkeleton } from "./AuditOverview/AuditOverview";
import { createAuditStore } from "../atoms/auditState";
import { withDefaultFluentTokens } from "../utils/theme";

export function AuditApp(props: IAuditAppProps): React.ReactElement {
  const { layout, variant } = props;
  // Hosts re-render with new objects; keep the store while the preset is unchanged.
  const stateKey = JSON.stringify(props.initialState ?? {});
  const initialState = React.useMemo(
    () => JSON.parse(stateKey) as IAuditInitialState,
    [stateKey],
  );
  const store = React.useMemo(
    () => createAuditStore(initialState),
    [initialState],
  );
  const instanceId = `spa-${React.useId().replace(/[^A-Za-z0-9_-]/g, "")}`;
  const themeContext = useSPFxTheme();
  const hostTheme: Theme | undefined = themeContext?.theme;
  const theme = React.useMemo(
    () => withDefaultFluentTokens(hostTheme),
    [hostTheme],
  );

  return (
    <IdPrefixProvider value={instanceId}>
      <FluentProvider theme={theme}>
        <ErrorBoundary
          onError={(error) => logError("Boundary", error)}
          fallbackRender={({ error, resetErrorBoundary }) => (
            <WorkspaceStateCard
              denied={false}
              message={errorMessage(error)}
              onRetry={resetErrorBoundary}
              layout={layout}
            />
          )}
        >
          <Provider key={stateKey} store={store}>
            {props.dataSource ? (
              <AuditWorkspace
                dataSource={props.dataSource}
                formatDate={props.formatDate}
                layout={layout}
                focus={initialState.focus}
                variant={variant}
                hideFunctions={props.hideFunctions}
                onExpand={props.onExpand}
                onSnapshotLoaded={props.onSnapshotLoaded}
              />
            ) : props.configurationError ? (
              <WorkspaceStateCard
                denied={false}
                message={props.configurationError}
                onRetry={props.onRetryConfiguration}
                layout={layout}
              />
            ) : variant === "overview" ? (
              <AuditOverviewSkeleton layout={layout} />
            ) : (
              <WorkspaceLoadingSkeleton layout={layout} />
            )}
          </Provider>
        </ErrorBoundary>
      </FluentProvider>
    </IdPrefixProvider>
  );
}
