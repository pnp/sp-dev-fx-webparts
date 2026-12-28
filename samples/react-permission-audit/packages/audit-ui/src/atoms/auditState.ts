import { atom, createStore } from "jotai";
import type {
  FunctionAppStatus,
  IAppPackage,
  IAppRow,
  IFunctionAppRow,
  IPermissionFilters,
  IPermissionRow,
} from "../models/Audit";
import { EMPTY_FILTERS, type ISort } from "@spfx-permission-audit/audit-core";
import type { AuditView, IAuditInitialState } from "../models/State";

export const viewAtom = atom<AuditView>("permissions");
export const permissionSearchAtom = atom("");
export const applicationSearchAtom = atom("");
export const functionSearchAtom = atom("");
export const functionStatusAtom = atom<FunctionAppStatus | "">("");
export const permissionFiltersAtom = atom<IPermissionFilters>(EMPTY_FILTERS);
export const permissionSortAtom = atom<ISort<IPermissionRow>>({
  field: "scope",
  descending: false,
});
export const applicationSortAtom = atom<ISort<IAppRow>>({
  field: "title",
  descending: false,
});
export const functionSortAtom = atom<ISort<IFunctionAppRow>>({
  field: "status",
  descending: true,
});
// Items whose details open in the full audit, for example from the overview.
export const requestedPermissionAtom = atom<IPermissionRow | undefined>(
  undefined,
);
export const requestedAppAtom = atom<IAppPackage | undefined>(undefined);
export const requestedFunctionAppAtom = atom<IFunctionAppRow | undefined>(
  undefined,
);

/** Creates the app store with an optional initial view, searches and filters. */
export function createAuditStore(
  state: IAuditInitialState = {},
): ReturnType<typeof createStore> {
  const store = createStore();
  if (state.view) store.set(viewAtom, state.view);
  if (state.permissionSearch)
    store.set(permissionSearchAtom, state.permissionSearch);
  if (state.permissionFilters) {
    const filters = state.permissionFilters;
    store.set(permissionFiltersAtom, {
      classification: filters.classification ?? EMPTY_FILTERS.classification,
      risk: filters.risk ?? EMPTY_FILTERS.risk,
      resource: filters.resource ?? EMPTY_FILTERS.resource,
      consent: filters.consent ?? EMPTY_FILTERS.consent,
      usage: filters.usage ?? EMPTY_FILTERS.usage,
    });
  }
  if (state.applicationSearch)
    store.set(applicationSearchAtom, state.applicationSearch);
  if (state.functionSearch) store.set(functionSearchAtom, state.functionSearch);
  if (state.functionStatus) store.set(functionStatusAtom, state.functionStatus);
  return store;
}
