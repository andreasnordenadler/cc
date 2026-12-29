import assert from "node:assert/strict";
import test from "node:test";
import { completeAppleOAuth, completeAppleSignIn } from "../apps/mobile/src/auth/completeAppleSignIn";
import { isAppleSignInCancellation, runAppleSignInWithOAuthFallback } from "../apps/mobile/src/auth/runAppleSignInWithOAuthFallback";
import { startNativeAppleSignIn } from "../apps/mobile/src/auth/startNativeAppleSignIn";

const redirectUrl = "sidequestchess://sso-callback";
const callback = { type: "success", url: redirectUrl + "?rotating_token_nonce=fixture" };

function attempt(calls: string[], error: unknown, stage: "credential" | "exchange" = "credential") {
  return {
    startNative: () => startNativeAppleSignIn({
      requestCredential: async () => {
        calls.push("credential");
        if (stage === "credential") throw error;
        return { identityToken: "fixture" };
      },
      createSignIn: async () => { calls.push("exchange"); throw error; },
      createSignUp: async () => assert.fail("unexpected sign-up"),
    }),
    completeNative: completeAppleSignIn,
    onCredentialUnavailable: () => { calls.push("offer"); },
    startOAuth: async () => { calls.push("browser"); return browserResult(calls, callback); },
    completeOAuth: (result: ReturnType<typeof browserResult>) => completeAppleOAuth(result, {
      redirectUrl,
      randomUUID: () => assert.fail("unexpected username creation"),
    }),
  };
}

function browserResult(calls: string[], authSessionResult: { type: string; url?: string }) {
  return {
    authSessionResult,
    createdSessionId: "returning",
    signIn: { createdSessionId: "returning" },
    setActive: async ({ session }: { session: string }) => { calls.push("active:" + session); },
  };
}

test("closing the iCloud prompt offers recovery once and waits for an explicit browser retry", async () => {
  for (const code of ["ERR_REQUEST_UNKNOWN", "ERR_REQUEST_NOT_HANDLED"]) {
    const calls: string[] = [];
    const flow = attempt(calls, Object.assign(new Error("Apple request unavailable"), { code }));
    assert.equal(await runAppleSignInWithOAuthFallback(flow), "unavailable");
    assert.deepEqual(calls, ["credential", "offer"]);
    assert.equal(await runAppleSignInWithOAuthFallback({ ...flow, browserOnly: true }), "oauth");
    assert.deepEqual(calls, ["credential", "offer", "browser", "active:returning"]);
  }
});

test("without a recovery option the original platform error reaches the caller", async () => {
  const calls: string[] = [];
  const error = { code: "ERR_REQUEST_UNKNOWN" };
  await assert.rejects(runAppleSignInWithOAuthFallback({
    ...attempt(calls, error),
    onCredentialUnavailable: undefined,
  }), (caught) => caught === error);
  assert.deepEqual(calls, ["credential"]);
});

test("cancellation, failed credentials and mixed errors never invite a browser retry", async () => {
  for (const error of [
    { code: "ERR_REQUEST_CANCELED" },
    { code: "ERR_REQUEST_FAILED" },
    { code: "network_error" },
    { code: "ERR_REQUEST_UNKNOWN", errors: [{ code: "ERR_REQUEST_CANCELED" }] },
    { code: "ERR_REQUEST_NOT_HANDLED", errors: [{ code: "authorization_invalid" }] },
    { errors: [{ code: "ERR_REQUEST_UNKNOWN" }] },
  ]) {
    const calls: string[] = [];
    await assert.rejects(runAppleSignInWithOAuthFallback(attempt(calls, error)), (caught) => caught === error);
    if (error.code === "ERR_REQUEST_CANCELED") assert.equal(isAppleSignInCancellation(error), true);
    assert.deepEqual(calls, ["credential"]);
  }
});

test("a Clerk exchange failure with the same code is never a missing Apple credential", async () => {
  for (const code of ["ERR_REQUEST_UNKNOWN", "ERR_REQUEST_NOT_HANDLED"]) {
    const calls: string[] = [];
    const error = { code };
    await assert.rejects(runAppleSignInWithOAuthFallback(attempt(calls, error, "exchange")), (caught) => caught === error);
    assert.deepEqual(calls, ["credential", "exchange"]);
  }
});

test("explicit browser recovery honors cancel and dismiss and validates the callback before activation", async () => {
  for (const type of ["cancel", "dismiss", "success"]) {
    const calls: string[] = [];
    const result = runAppleSignInWithOAuthFallback({
      ...attempt(calls, { code: "ERR_REQUEST_UNKNOWN" }),
      browserOnly: true,
      startOAuth: async () => {
        calls.push("browser");
        return browserResult(calls, { type, url: "sidequestchess://wrong-path" });
      },
    });
    if (type === "success") await assert.rejects(result, /expected callback/);
    else assert.equal(await result, "canceled");
    assert.deepEqual(calls, ["browser"]);
  }
});
