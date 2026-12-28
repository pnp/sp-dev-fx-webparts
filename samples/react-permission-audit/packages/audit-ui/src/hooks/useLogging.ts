import { Log } from "@microsoft/sp-core-library";

export function logError(context: string, error: unknown): void {
  Log.error(
    `SPA:${context}`,
    error instanceof Error ? error : new Error(String(error)),
  );
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
