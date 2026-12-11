import type {
  IAppPackage,
  IRawGrant,
  IResourceAndScope,
  IResourceInfo,
} from "./Audit";

export interface IBuildPermissionRowsInput {
  grants: readonly IRawGrant[];
  resources: ReadonlyMap<string, IResourceInfo>;
  apps: readonly IAppPackage[];
  defaults: readonly IResourceAndScope[];
}

export interface ISort<T> {
  field: keyof T & string;
  descending: boolean;
}
