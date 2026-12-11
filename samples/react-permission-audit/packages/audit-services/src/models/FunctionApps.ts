import type { IFunctionAppConfig } from "@spfx-permission-audit/audit-core";

export interface IFunctionAppResource {
  id: string;
  name: string;
  type: string;
  subscriptionId: string;
  subscription?: string | null;
  resourceGroup: string;
  state?: string | null;
  hostNames?: string[] | null;
}

export interface IResourceGraphPage {
  data?: IFunctionAppResource[];
  $skipToken?: string;
}

export interface IAuthSettingsV2 {
  properties?: {
    platform?: { enabled?: boolean | null } | null;
    globalValidation?: {
      requireAuthentication?: boolean | null;
      unauthenticatedClientAction?: string | null;
    } | null;
    identityProviders?: {
      azureActiveDirectory?: {
        enabled?: boolean | null;
        registration?: { clientId?: string | null } | null;
        validation?: {
          allowedAudiences?: string[] | null;
          defaultAuthorizationPolicy?: {
            allowedApplications?: string[] | null;
          } | null;
        } | null;
      } | null;
    } | null;
  };
}

export interface ISiteConfig {
  properties?: { cors?: { allowedOrigins?: string[] | null } | null };
}

export type AuthFields = Pick<
  IFunctionAppConfig,
  | "entraAuth"
  | "clientId"
  | "audiences"
  | "allowedApplications"
  | "allowsAnonymous"
>;
