const assert = require("node:assert/strict");
const test = require("node:test");
const { classifyAzureScanFailure } = require("../lib");

test("classifies the Copilot host popup failure as a sign-in host issue", () => {
  const message =
    "Azure sign-in could not open a popup window in the Microsoft 365 Copilot host (MSAL popup_window_error). Function App scanning is unavailable in this host.";
  assert.equal(classifyAzureScanFailure(message), "host_sign_in");
});

test("classifies a bare popup_window_error code", () => {
  assert.equal(classifyAzureScanFailure("MSAL popup_window_error"), "host_sign_in");
});

test("classifies a cancelled sign-in separately", () => {
  assert.equal(
    classifyAzureScanFailure(
      "Azure sign-in was cancelled in the browser. Function App scanning is unavailable for this attempt; retry and complete the sign-in to scan Azure.",
    ),
    "sign_in_cancelled",
  );
});

test("classifies admin/consent and AADSTS challenges", () => {
  assert.equal(
    classifyAzureScanFailure(
      "Azure sign-in needs administrator action (AADSTS70011): consent required.",
    ),
    "admin_consent",
  );
  assert.equal(classifyAzureScanFailure("interaction_required"), "admin_consent");
});

test("classifies network and CORS failures", () => {
  assert.equal(
    classifyAzureScanFailure(
      "The Azure Resource Manager request could not reach the service (network or CORS error).",
    ),
    "network",
  );
  assert.equal(classifyAzureScanFailure("Failed to fetch over CORS"), "network");
});

test("empty or unrecognized errors fall back to unknown", () => {
  assert.equal(classifyAzureScanFailure(undefined), "unknown");
  assert.equal(classifyAzureScanFailure(""), "unknown");
  assert.equal(classifyAzureScanFailure("HTTP 503 Service Unavailable"), "unknown");
});