import type { MSGraphClientFactory } from "@microsoft/sp-http";
import {
  AadHttpClient,
  SPHttpClient,
  type AadHttpClientFactory,
  type HttpClientResponse,
  type SPHttpClientResponse,
} from "@microsoft/sp-http";

import { ARM_URL } from "@spfx-permission-audit/audit-services";
import {
  AuditRequestError,
  type IArmRequester,
  type IHttpRequester,
} from "./AuditRequestError";
import type { IGraphError } from "../models/Services";

function toGraphError(error: unknown): AuditRequestError {
  const failure = (error ?? {}) as IGraphError;
  let message = failure.message;
  if (!message && typeof failure.body === "string") {
    try {
      message = (JSON.parse(failure.body) as { error?: { message?: string } })
        .error?.message;
    } catch {
      message = failure.body;
    }
  }
  return new AuditRequestError(
    message || failure.code || "Microsoft Graph request failed.",
    failure.statusCode,
  );
}

export async function createGraphRequester(
  factory: MSGraphClientFactory,
): Promise<IHttpRequester> {
  const client = await factory.getClient("3");
  return {
    async get<T>(url: string, signal?: AbortSignal): Promise<T> {
      if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
      try {
        return (await client.api(url).version("v1.0").get()) as T;
      } catch (error) {
        throw toGraphError(error);
      }
    },
  };
}

export function createSharePointRequester(
  client: SPHttpClient,
): IHttpRequester {
  return {
    async get<T>(url: string, signal?: AbortSignal): Promise<T> {
      const response: SPHttpClientResponse = await client.get(
        url,
        SPHttpClient.configurations.v1,
        { headers: { Accept: "application/json;odata=nometadata" }, signal },
      );
      if (!response.ok) {
        let message = `${response.status} ${response.statusText}`;
        try {
          const body = (await response.json()) as {
            "odata.error"?: { message?: { value?: string } };
          };
          message = body["odata.error"]?.message?.value ?? message;
        } catch {
          // Keep the HTTP status text.
        }
        throw new AuditRequestError(message, response.status);
      }
      return (await response.json()) as T;
    },
  };
}

async function readArmResponse<T>(response: HttpClientResponse): Promise<T> {
  if (!response.ok) {
    let message = `${response.status} ${response.statusText}`;
    try {
      const body = (await response.json()) as { error?: { message?: string } };
      message = body.error?.message ?? message;
    } catch {
      // Keep the HTTP status text.
    }
    throw new AuditRequestError(message, response.status);
  }
  return (await response.json()) as T;
}

/** Calls Azure Resource Manager with the signed-in user's Azure permissions. */
export async function createArmRequester(
  factory: AadHttpClientFactory,
): Promise<IArmRequester> {
  const client = await factory.getClient(ARM_URL);
  return {
    async get<T>(url: string, signal?: AbortSignal): Promise<T> {
      return readArmResponse<T>(
        await client.get(url, AadHttpClient.configurations.v1, { signal }),
      );
    },
    async post<T>(
      url: string,
      body: unknown,
      signal?: AbortSignal,
    ): Promise<T> {
      return readArmResponse<T>(
        await client.post(url, AadHttpClient.configurations.v1, {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal,
        }),
      );
    },
  };
}
