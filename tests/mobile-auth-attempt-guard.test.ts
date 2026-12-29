import assert from "node:assert/strict";
import test from "node:test";
import { createAuthAttemptGuard } from "../apps/mobile/src/auth/authAttemptGuard";

test("pending Apple transfer owns Clerk resources until activation finishes", async () => {
  const guard = createAuthAttemptGuard();
  let release!: () => void;
  const wait = new Promise<void>((resolve) => { release = resolve; });
  const calls: string[] = [];
  const submit = guard.form(async (value: string) => { calls.push(value); return "complete"; });
  const apple = guard.social(async () => { calls.push("apple"); await wait; calls.push("active"); });
  await guard.social(async () => { calls.push("overlap"); });
  await assert.rejects(submit("password"), /wait/);
  release();
  await apple;
  assert.equal(await submit("retry"), "complete");
  assert.deepEqual(calls, ["apple", "active", "retry"]);
});

test("Apple cannot replace a pending password attempt and can retry after errors", async () => {
  const guard = createAuthAttemptGuard();
  const calls: string[] = [];
  const press = () => guard.social(async () => { calls.push("apple"); });
  await assert.rejects(guard.form(async () => {
    await press();
    throw new Error("offline");
  })(undefined), /offline/);
  assert.deepEqual(calls, []);
  await assert.rejects(guard.social(async () => { throw new Error("canceled"); }), /canceled/);
  await press();
  assert.deepEqual(calls, ["apple"]);
});
