import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { appleAuthFailureDiagnostic } from "../apps/mobile/src/auth/appleAuthDiagnostics";
import { runAppleSignInWithOAuthFallback } from "../apps/mobile/src/auth/runAppleSignInWithOAuthFallback";

const mobile = createRequire(new URL("../apps/mobile/package.json", import.meta.url));
const clerk = createRequire(mobile.resolve("@clerk/clerk-expo"));
const { ClerkAPIResponseError } = clerk("@clerk/shared/error");

function wrapped(status: number, ...codes: string[]) {
  return new ClerkAPIResponseError("private message", {
    status,
    data: codes.map((code) => ({ code, message: "private details" })),
  });
}

function run(error: unknown, calls: string[]) {
  return runAppleSignInWithOAuthFallback({
    startNative: async () => { calls.push("native"); throw error; },
    completeNative: async () => { throw new Error("unexpected native activation"); },
    startOAuth: async () => { calls.push("browser"); return {}; },
    completeOAuth: async () => { calls.push("activate"); return "complete"; },
  });
}

test("the mobile Clerk SDK's wrapped 403 authorization_invalid gets one fresh browser authorization", async () => {
  const calls: string[] = [];
  const error = wrapped(403, "authorization_invalid");
  assert.equal(await run(error, calls), "oauth");
  assert.deepEqual(calls, ["native", "browser", "activate"]);
  assert.deepEqual(appleAuthFailureDiagnostic("clerk_sign_in", error),
    { stage: "clerk_sign_in", outcome: "failed", code: "authorization_invalid" });
});

test("Clerk failure wrappers cannot promote mixed, missing, canceled or unrelated errors to an Apple fallback", async () => {
  const auth = { code: "authorization_invalid" };
  for (const error of [
    wrapped(403), wrapped(429, auth.code), wrapped(403, "oauth_token_expired"),
    wrapped(403, auth.code, "network_error"), wrapped(403, auth.code, "ERR_REQUEST_CANCELED"),
    { code: "api_response_error", status: 403, errors: [auth, null] },
    { code: "api_response_error", status: 403, errors: [auth, {}] },
    { code: "api_response_error", status: 403, errors: [{ ...auth, errors: [{ code: "network_error" }] }] },
  ]) {
    const calls: string[] = [];
    await assert.rejects(run(error, calls), (caught) => caught === error);
    assert.deepEqual(calls, ["native"]);
  }
  assert.equal(appleAuthFailureDiagnostic("clerk_sign_in", wrapped(403, "private")).code, "api_response_error");
});
