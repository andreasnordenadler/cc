import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { deleteMobileAccount } from "../apps/mobile/src/api/sqc";
import { finalizeMobileAccountDeletion } from "../apps/mobile/src/account/finalizeMobileAccountDeletion";
import { DELETE_ACCOUNT_CONFIRMATION } from "../src/lib/account-deletion";

test("mobile account deletion sends bearer auth and exact confirmation to the first-party endpoint", async () => {
  const originalFetch = globalThis.fetch;
  let request: Request | null = null;
  globalThis.fetch = async (input, init) => {
    request = new Request(input, init);
    return Response.json({ ok: true, code: "account_deleted", message: "deleted" });
  };

  try {
    const result = await deleteMobileAccount({ sessionToken: "session-token", confirmation: DELETE_ACCOUNT_CONFIRMATION });
    assert.equal(result.ok, true);
    assert.ok(request);
    const sentRequest = request as unknown as Request;
    assert.equal(sentRequest.method, "DELETE");
    assert.equal(sentRequest.headers.get("authorization"), "Bearer session-token");
    assert.deepEqual(await sentRequest.json(), { confirmation: DELETE_ACCOUNT_CONFIRMATION });
    assert.equal(new URL(sentRequest.url).pathname, "/api/mobile/account");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("mobile account deletion exposes the server safe error", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json(
    { ok: false, code: "deletion_temporarily_unavailable", message: "Please try again." },
    { status: 503 },
  );

  try {
    await assert.rejects(
      deleteMobileAccount({ sessionToken: "session-token", confirmation: DELETE_ACCOUNT_CONFIRMATION }),
      /Please try again/,
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("mobile account deletion requires the exact successful route acknowledgement", async () => {
  const originalFetch = globalThis.fetch;
  try {
    for (const payload of [null, { ok: true }, { ok: false, code: "account_deleted" }, { ok: true, code: "confirmation_required" }]) {
      globalThis.fetch = async () => Response.json(payload);
      await assert.rejects(deleteMobileAccount({ sessionToken: "fixture-only", confirmation: DELETE_ACCOUNT_CONFIRMATION }), /could not be confirmed/);
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("mobile account deletion success copy does not promise deletion beyond the documented retention scope", async () => {
  const source = await readFile(new URL("../apps/mobile/App.tsx", import.meta.url), "utf8");

  assert.doesNotMatch(source, /account and saved data were permanently deleted/i);
  assert.match(source, /Your account was deleted and you have been signed out/i);
});

test("mobile account deletion remains successful when post-deletion sign-out fails", async () => {
  let deletionCalls = 0;
  const result = await finalizeMobileAccountDeletion({
    deleteAccount: async () => {
      deletionCalls += 1;
    },
    signOut: async () => {
      throw new Error("session already ended");
    },
  });

  assert.equal(deletionCalls, 1);
  assert.deepEqual(result, { signedOut: false });

  const source = await readFile(new URL("../apps/mobile/App.tsx", import.meta.url), "utf8");
  assert.match(source, /finalizeMobileAccountDeletion/);
  assert.match(source, /Your account was deleted\. Sign-out cleanup did not finish; close and reopen the app\./);
});
