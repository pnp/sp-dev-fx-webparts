/* eslint-disable @rushstack/no-new-null -- Azure Resource Manager responses use null. */
import type { IFunctionAppConfig } from "@spfx-permission-audit/audit-core";
import {
  ARM_URL,
  ARM_WEB_API_VERSION,
  FUNCTION_APPS_QUERY,
  RESOURCE_GRAPH_URL,
} from "../constants/audit";
import { mapWithConcurrency } from "../utils/mapWithConcurrency";
import type { IArmRequester } from "../models/Requesters";
import type {
  AuthFields,
  IAuthSettingsV2,
  IFunctionAppResource,
  IResourceGraphPage,
  ISiteConfig,
} from "../models/FunctionApps";

const UNREAD_AUTH: AuthFields = {
  entraAuth: false,
  clientId: "",
  audiences: [],
  allowedApplications: [],
  allowsAnonymous: false,
};

async function queryFunctionApps(
  arm: IArmRequester,
  signal?: AbortSignal,
): Promise<IFunctionAppResource[]> {
  const resources: IFunctionAppResource[] = [];
  let skipToken: string | undefined;
  do {
    const page: IResourceGraphPage = await arm.post(
      RESOURCE_GRAPH_URL,
      {
        query: FUNCTION_APPS_QUERY,
        options: { resultFormat: "objectArray", $skipToken: skipToken },
      },
      signal,
    );
    resources.push(...(page.data ?? []));
    skipToken = page.$skipToken;
  } while (skipToken);
  return resources;
}

function toAuthFields(settings: IAuthSettingsV2): AuthFields {
  const properties = settings.properties ?? {};
  const entra = properties.identityProviders?.azureActiveDirectory;
  const validation = entra?.validation;
  const global = properties.globalValidation;
  return {
    entraAuth: !!properties.platform?.enabled && !!entra?.enabled,
    clientId: entra?.registration?.clientId ?? "",
    audiences: validation?.allowedAudiences ?? [],
    allowedApplications:
      validation?.defaultAuthorizationPolicy?.allowedApplications ?? [],
    allowsAnonymous:
      global?.requireAuthentication === false ||
      global?.unauthenticatedClientAction === "AllowAnonymous",
  };
}

async function readFunctionApp(
  arm: IArmRequester,
  resource: IFunctionAppResource,
  signal?: AbortSignal,
): Promise<IFunctionAppConfig> {
  const app = {
    id: resource.id,
    name: resource.name,
    isSlot: /\/slots$/i.test(resource.type),
    subscriptionId: resource.subscriptionId,
    subscription: resource.subscription || resource.subscriptionId,
    resourceGroup: resource.resourceGroup,
    state: resource.state ?? "",
    hostNames: resource.hostNames ?? [],
  };
  const configUrl = `${ARM_URL}${resource.id}/config`;
  try {
    const [auth, site] = await Promise.all([
      arm.get<IAuthSettingsV2>(
        `${configUrl}/authsettingsV2?api-version=${ARM_WEB_API_VERSION}`,
        signal,
      ),
      arm.get<ISiteConfig>(
        `${configUrl}/web?api-version=${ARM_WEB_API_VERSION}`,
        signal,
      ),
    ]);
    return {
      ...app,
      ...toAuthFields(auth),
      corsOrigins: site.properties?.cors?.allowedOrigins ?? [],
    };
  } catch (error) {
    return {
      ...app,
      ...UNREAD_AUTH,
      corsOrigins: [],
      readError: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Lists Function Apps with Azure Resource Graph, then reads each app's
 * authentication settings (without secrets) and CORS origins.
 */
export async function readFunctionApps(
  arm: IArmRequester,
  signal?: AbortSignal,
): Promise<IFunctionAppConfig[]> {
  const resources = await queryFunctionApps(arm, signal);
  return mapWithConcurrency(resources, 6, (resource) =>
    readFunctionApp(arm, resource, signal),
  );
}
