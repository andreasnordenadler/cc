import assert from "node:assert/strict";
import test from "node:test";
import { startNativeAppleSignIn } from "../apps/mobile/src/auth/startNativeAppleSignIn";
import * as diagnostics from "../apps/mobile/src/auth/appleAuthDiagnostics";
import { readFileSync } from "node:fs";
import { runAppleSignInWithOAuthFallback } from "../apps/mobile/src/auth/runAppleSignInWithOAuthFallback";

test("support reference preserves native requirements plus fallback error with no arbitrary text", () => {
  const reference = diagnostics.appleAuthSupportReference([
    { stage: "clerk_sign_up", outcome: "returned", status: "missing_requirements", missingFields: ["username", "PRIVATE_EMAIL"], unverifiedFields: ["email_address"], sessionCreated: false },
    { stage: "oauth_flow", outcome: "failed", code: "authorization_invalid" },
    { stage: "PRIVATE_STAGE", outcome: "failed", code: "PRIVATE_TOKEN", status: "PRIVATE_STATUS" },
  ]);
  assert.equal(reference, "Apple: clerk_sign_up/returned/missing_requirements/missing=username/unverified=email_address/session=no > oauth_flow/failed/authorization_invalid");
  assert.doesNotMatch(reference, /PRIVATE/);
  assert.equal(diagnostics.appleAuthSupportReference([]), "Apple: no_stage");
  assert.ok(diagnostics.appleAuthSupportReference(Array(1000).fill({ stage: "oauth_flow", outcome: "failed", code: "authorization_invalid" })).length <= 1200);
});

test("Apple alert uses an attempt-local safe reference and both native and OAuth report into it", () => {
  const app = readFileSync(new URL("../apps/mobile/App.tsx", import.meta.url), "utf8");
  const apple = app.slice(app.indexOf("const startAppleSignIn ="), app.indexOf("const startPasswordSignIn ="));
  assert.match(apple, /const appleDiagnostics: AppleAuthDiagnostic\[\] = \[\]/);
  assert.equal((apple.match(/onDiagnostic: reportAppleDiagnostic/g) ?? []).length, 2);
  assert.match(apple, /appleAuthSupportReference\(appleDiagnostics\)/);
  assert.doesNotMatch(apple, /console\.|JSON\.stringify\(caught|caught\.message/);
});

test("OAuth fallback failure retains its own stage without swallowing native diagnosis", async () => {
  const events: unknown[] = [];
  const original = { code: "PRIVATE_PROVIDER_CODE", message: "PRIVATE_MESSAGE" };
  await assert.rejects(runAppleSignInWithOAuthFallback({
    startNative: async () => ({ createdSessionId: null }),
    completeNative: async () => "fallback" as const,
    startOAuth: async () => { throw original; },
    completeOAuth: async () => "complete" as const,
    onDiagnostic: (event) => events.push(event),
  }), (caught) => caught === original);
  assert.deepEqual(events, [
    { stage: "native_activation", outcome: "started" },
    { stage: "native_activation", outcome: "returned" },
    { stage: "oauth_flow", outcome: "started" },
    { stage: "oauth_flow", outcome: "failed", code: "unknown" },
  ]);
});

test("failed native Clerk exchange reports only allowlisted code and preserves original error", async () => {
  const events: unknown[] = [];
  const error = { errors: [{ code: "authorization_invalid", message: "PRIVATE_TOKEN", meta: { email: "PRIVATE_EMAIL" } }] };
  await assert.rejects(startNativeAppleSignIn({
    requestCredential: async () => ({ identityToken: "PRIVATE_TOKEN" }),
    createSignIn: async () => { throw error; },
    createSignUp: async () => ({ createdSessionId: null }),
    onDiagnostic: (event) => events.push(event),
  }), (caught) => caught === error);
  assert.deepEqual(events.at(-1), { stage: "clerk_sign_in", outcome: "failed", code: "authorization_invalid" });
  assert.doesNotMatch(JSON.stringify(events), /PRIVATE|message|meta/);
});

test("native Apple reports transfer status and required field names without identity data", async () => {
  const events: unknown[] = [];
  await startNativeAppleSignIn({
    requestCredential: async () => ({ identityToken: "SENSITIVE_IDENTITY_TOKEN" }),
    createSignIn: async () => ({
      createdSessionId: null, status: "needs_first_factor",
      firstFactorVerification: { status: "transferable" },
      identifier: "PRIVATE_EMAIL@example.test",
    }),
    createSignUp: async () => ({
      createdSessionId: null, status: "missing_requirements",
      missingFields: ["username", "PRIVATE_EMAIL@example.test"],
      unverifiedFields: ["email_address"],
      unsafeMetadata: { secret: "SECRET" },
    }),
    onDiagnostic: (event) => events.push(event),
  });
  assert.deepEqual(events, [
    { stage: "apple_credential", outcome: "started" },
    { stage: "apple_credential", outcome: "complete" },
    { stage: "clerk_sign_in", outcome: "started" },
    { stage: "clerk_sign_in", outcome: "returned", status: "needs_first_factor", verification: "transferable", sessionCreated: false },
    { stage: "clerk_sign_up", outcome: "started" },
    { stage: "clerk_sign_up", outcome: "returned", status: "missing_requirements", missingFields: ["username"], unverifiedFields: ["email_address"], sessionCreated: false },
  ]);
  assert.doesNotMatch(JSON.stringify(events), /SENSITIVE|PRIVATE|SECRET|identifier|unsafeMetadata/);
});
