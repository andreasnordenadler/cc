import assert from "node:assert/strict";
import test from "node:test";
import { loadMobileAccount } from "../apps/mobile/src/account/loadMobileAccount";
import { appleAuthSupportReference, type AppleAuthDiagnostic } from "../apps/mobile/src/auth/appleAuthDiagnostics";
import { completeAppleOAuth, completeAppleSignIn, type AppleSignUp } from "../apps/mobile/src/auth/completeAppleSignIn";
import { runAppleSignInWithOAuthFallback } from "../apps/mobile/src/auth/runAppleSignInWithOAuthFallback";
import { startNativeAppleSignIn } from "../apps/mobile/src/auth/startNativeAppleSignIn";

const randomUUID = () => "1f6b2c68-4f97-4532-a449-a62fc10ab4ca";
const redirectUrl = "sidequestchess://sso-callback";
const oauthOptions = { randomUUID, redirectUrl };
const callback = { type: "success", url: redirectUrl + "?rotating_token_nonce=fixture" };
const transferable = { createdSessionId: null, firstFactorVerification: { status: "transferable" } };
const noBrowser = async (): Promise<never> => { throw new Error("unexpected browser sign-in"); };

function pendingSignUp(overrides: Partial<AppleSignUp> = {}): AppleSignUp {
  return {
    id: "pending-apple",
    status: "missing_requirements",
    missingFields: ["username"],
    unverifiedFields: [],
    createdSessionId: null,
    createdUserId: null,
    username: null,
    update: async () => ({ id: "pending-apple", status: "complete", createdSessionId: "session-new" }),
    ...overrides,
  };
}

test("fresh native Apple sign-up completes the transferred username requirement, activates, then loads the account", async () => {
  const events: AppleAuthDiagnostic[] = [];
  const calls: string[] = [];
  const options = { ...oauthOptions, onDiagnostic: (event: AppleAuthDiagnostic) => events.push(event) };
  const flow = await runAppleSignInWithOAuthFallback({
    startNative: () => startNativeAppleSignIn({
      requestCredential: async () => ({ identityToken: "test-token", email: "private@privaterelay.appleid.com", fullName: null }),
      createSignIn: async (params) => {
        assert.deepEqual(params, { strategy: "oauth_token_apple", token: "test-token" });
        calls.push("exchange");
        return transferable;
      },
      createSignUp: async (params) => {
        assert.deepEqual(params, { transfer: true });
        calls.push("transfer");
        return pendingSignUp({ update: async (payload) => {
          assert.deepEqual(payload, { username: "player1f6b2c684f974532" });
          calls.push("username");
          return { id: "pending-apple", status: "complete", createdSessionId: "session-new" };
        } });
      },
      setActive: async ({ session }) => { calls.push(session); },
      onDiagnostic: options.onDiagnostic,
    }),
    completeNative: (result) => completeAppleSignIn(result, options),
    startOAuth: noBrowser,
    completeOAuth: (result) => completeAppleOAuth(result, options),
    onDiagnostic: options.onDiagnostic,
  });
  assert.equal(flow, "native");
  assert.deepEqual(calls, ["exchange", "transfer", "username", "session-new"]);
  const reference = appleAuthSupportReference(events);
  assert.match(reference, /clerk_sign_in\/returned\/transferable/);
  assert.match(reference, /missing=username/);
  assert.match(reference, /clerk_sign_up\/returned\/complete\/session=yes/);
  assert.doesNotMatch(JSON.stringify(events), /test-token|privaterelay|player1f6|session-new|pending-apple/);

  const account = await loadMobileAccount({
    isLoaded: true, isSignedIn: true,
    getSessionToken: async () => "clerk-bearer",
    fetchAccount: async (token) => {
      assert.equal(token, "clerk-bearer");
      return { authenticated: true };
    },
    applyAccount: (value) => assert.equal(value.authenticated, true),
    fallbackAccount: { authenticated: false },
  });
  assert.equal(account.authenticated, true);
});

test("returning authorization uses only the existing session even when Apple supplies no name or email", async () => {
  const calls: string[] = [];
  const result = await startNativeAppleSignIn({
    requestCredential: async () => ({ identityToken: "return-token", email: null, fullName: null }),
    createSignIn: async () => ({ status: "complete", createdSessionId: "returning" }),
    createSignUp: async () => { throw new Error("unexpected transfer"); },
    setActive: async ({ session }) => { calls.push(session); },
  });
  await completeAppleSignIn(result, { randomUUID: () => { throw new Error("unexpected username"); } });
  assert.deepEqual(calls, ["returning"]);
});

test("Apple browser fallback finishes its own successful transfer without reusing the native token", async () => {
  const calls: string[] = [];
  const result = await runAppleSignInWithOAuthFallback({
    startNative: async () => { throw { errors: [{ code: "authorization_invalid" }] }; },
    completeNative: completeAppleSignIn,
    startOAuth: async () => ({
      authSessionResult: callback,
      signIn: transferable, signUp: pendingSignUp(), createdSessionId: null,
      setActive: async ({ session }: { session: string }) => { calls.push(session); },
    }),
    completeOAuth: (value) => completeAppleOAuth(value, oauthOptions),
  });
  assert.equal(result, "oauth");
  assert.deepEqual(calls, ["session-new"]);
});

test("dismissed, failed and unrelated callbacks never resume a stale Clerk sign-up", async () => {
  const callbacks: string[] = [];
  const pending = {
    signIn: transferable, signUp: pendingSignUp({ update: async () => { callbacks.push("updated"); return {}; } }),
    createdSessionId: null, setActive: async () => { callbacks.push("active"); },
  };
  for (const type of ["cancel", "dismiss"]) {
    assert.equal(await completeAppleOAuth({ ...pending, authSessionResult: { type } }, oauthOptions), "canceled");
  }
  await assert.rejects(completeAppleOAuth({ ...pending, authSessionResult: { type: "error" } }, oauthOptions));
  await assert.rejects(completeAppleOAuth({ ...pending, authSessionResult: callback, signIn: {} }, oauthOptions));
  for (const url of [undefined, "", "sidequestchess://sso-callback-other", "https://example.org/sso-callback"]) {
    await assert.rejects(completeAppleOAuth({ ...pending, authSessionResult: { type: "success", url } }, oauthOptions), /expected callback/);
  }
  assert.deepEqual(callbacks, []);
});

test("missing verification, existing user data and unrelated required fields are left untouched", async () => {
  const calls: string[] = [];
  for (const fields of [
    { missingFields: ["username", "legal_accepted"] },
    { unverifiedFields: ["email_address"] },
    { username: "existing" }, { createdUserId: "existing" }, { id: undefined },
  ]) {
    const signUp = pendingSignUp({ ...fields, update: async () => { calls.push("updated"); return {}; } });
    await assert.rejects(completeAppleSignIn({
      signUp, createdSessionId: null, setActive: async () => { calls.push("active"); },
    }, { randomUUID }), /additional verification/);
  }
  assert.deepEqual(calls, []);
});

test("network failure, incomplete update and a different sign-up never activate or start another login", async () => {
  const calls: string[] = [];
  for (const update of [
    async () => { throw { code: "network_error" }; },
    async () => ({ id: "pending-apple", status: "missing_requirements", createdSessionId: "wrong" }),
    async () => ({ id: "different", status: "complete", createdSessionId: "wrong" }),
    async () => ({ id: "pending-apple", status: "complete", createdSessionId: null }),
  ]) {
    await assert.rejects(runAppleSignInWithOAuthFallback({
      startNative: async () => ({
        createdSessionId: null, signUp: pendingSignUp({ update }),
        setActive: async () => { calls.push("active"); },
      }),
      completeNative: (result) => completeAppleSignIn(result, { randomUUID }),
      startOAuth: async () => { calls.push("browser"); },
      completeOAuth: async () => "complete",
    }));
  }
  assert.deepEqual(calls, []);
});

test("offline or rejected Apple token stops before transfer or activation", async () => {
  for (const code of ["network_error", "oauth_token_invalid", "oauth_token_expired"]) {
    const error = { errors: [{ code }] };
    await assert.rejects(runAppleSignInWithOAuthFallback({
      startNative: () => startNativeAppleSignIn({
        requestCredential: async () => ({ identityToken: "fixture" }),
        createSignIn: async () => { throw error; },
        createSignUp: async () => { throw new Error("unexpected transfer"); },
      }),
      completeNative: completeAppleSignIn,
      startOAuth: noBrowser,
      completeOAuth: async () => "complete",
    }), (caught) => caught === error);
  }
});

test("returning browser callbacks cannot activate a stale sign-up session", async () => {
  const calls: string[] = [];
  const result = {
    signIn: { createdSessionId: "returning" },
    signUp: { createdSessionId: "stale" },
    authSessionResult: callback,
    setActive: async ({ session }: { session: string }) => { calls.push(session); },
  };
  await assert.rejects(completeAppleOAuth({ ...result, createdSessionId: "stale" }, oauthOptions), /unrelated/);
  await completeAppleOAuth({ ...result, createdSessionId: "returning" }, oauthOptions);
  assert.deepEqual(calls, ["returning"]);
});
