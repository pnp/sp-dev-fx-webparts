/**
 * Classifies an Azure Resource Manager scan failure enough for the UI to show
 * correct guidance. The web part historically showed permission-approval
 * guidance for every scan error, which is wrong when the failure is a host
 * popup block (no consent is involved) or a network problem.
 *
 * Only the error string produced by the host adapter is inspected; no tokens,
 * headers or raw response bodies.
 */
export type AzureScanFailureKind =
  | "host_sign_in"
  | "sign_in_cancelled"
  | "admin_consent"
  | "network"
  | "unknown";

export function classifyAzureScanFailure(
  error: string | undefined,
): AzureScanFailureKind {
  const text = (error ?? "").toLowerCase();
  if (!text) return "unknown";
  // The Copilot host reports MSAL popup_window_error; the web part surfaces an
  // equivalent popup/sign-in window failure. No consent state is implied.
  if (text.includes("popup") || text.includes("sign-in could not open"))
    return "host_sign_in";
  if (text.includes("cancelled") || text.includes("canceled"))
    return "sign_in_cancelled";
  if (
    text.includes("administrator action") ||
    text.includes("consent") ||
    text.includes("conditional access") ||
    text.includes("interaction_required") ||
    text.includes("aadsts")
  )
    return "admin_consent";
  if (
    text.includes("network") ||
    text.includes("cors") ||
    text.includes("could not reach")
  )
    return "network";
  return "unknown";
}