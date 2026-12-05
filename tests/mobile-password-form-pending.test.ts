import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const source = ts.createSourceFile("App.tsx", readFileSync(new URL("../apps/mobile/App.tsx", import.meta.url), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const panel = source.statements.find((node): node is ts.FunctionDeclaration => ts.isFunctionDeclaration(node) && node.name?.text === "PasswordAuthPanel");
assert.ok(panel?.body);
const names = ["resetVerificationState", "choosePasswordMode", "changeIdentifier", "changePassword", "changeVerificationCode", "submitPasswordAuth", "performPasswordAuth"];
const handlers = names.map(name => {
  const found = panel.body!.statements.find((node): node is ts.FunctionDeclaration => ts.isFunctionDeclaration(node) && node.name?.text === name);
  assert.ok(found, `real PasswordAuthPanel ${name} handler is required`);
  return found.getText(source);
});
const compiled = ts.transpileModule(handlers.join("\n"), { compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.None } }).outputText;

type Mode = "sign-in" | "sign-up" | "reset";
type State = { mode: Mode; identifier: string; password: string; verificationCode: string; pendingVerificationIdentifier: string | null; pendingSignInSecondFactor: boolean; pendingResetIdentifier: string | null; resetCodeVerified: boolean; busy: boolean; message: string | null; error: string | null };
type AuthFixture = {
  startPasswordSignIn?: (input: { identifier: string; password: string }) => Promise<{ status: string }>;
  startPasswordSignUp?: (input: { identifier: string; password: string }) => Promise<{ status: string; identifier?: string }>;
  completePasswordSignInSecondFactor?: (input: { code: string }) => Promise<void>;
  attemptPasswordSignUpVerification?: (input: { code: string }) => Promise<void>;
  startPasswordReset?: (input: { identifier: string }) => Promise<{ identifier: string }>;
  verifyPasswordResetCode?: (input: { code: string }) => Promise<void>;
  completePasswordReset?: (input: { password: string }) => Promise<void>;
};
type Handlers = { choosePasswordMode: (mode: Mode) => void; changeIdentifier: (value: string) => void; changePassword: (value: string) => void; changeVerificationCode: (value: string) => void; submitPasswordAuth: () => Promise<void> };

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((success, failure) => { resolve = success; reject = failure; });
  return { promise, resolve, reject };
}

function fixture(authBridge: AuthFixture, initial: Partial<State> = {}) {
  const state: State = { mode: "sign-up", identifier: "fixture@example.invalid", password: "fixture-password", verificationCode: "", pendingVerificationIdentifier: null, pendingSignInSecondFactor: false, pendingResetIdentifier: null, resetCodeVerified: false, busy: false, message: null, error: null, ...initial };
  const requestInFlight = { current: false };
  let refreshes = 0;
  const setter = <K extends keyof State>(key: K) => (value: State[K]) => { state[key] = value; };

  // Capture the real handler closures as a React render would. The same ref is
  // shared with the next render and the native handlers queued before it.
  function render() {
    const values = {
      ...state, requestInFlight, authBridge,
      passwordAuthAvailable: true, passwordResetAvailable: true,
      waitingForVerification: state.mode === "sign-up" && Boolean(state.pendingVerificationIdentifier),
      waitingForSignInSecondFactor: state.mode === "sign-in" && state.pendingSignInSecondFactor,
      waitingForResetCode: state.mode === "reset" && Boolean(state.pendingResetIdentifier),
      setMode: setter("mode"), setIdentifier: setter("identifier"), setPassword: setter("password"), setVerificationCode: setter("verificationCode"),
      setPendingVerificationIdentifier: setter("pendingVerificationIdentifier"), setPendingSignInSecondFactor: setter("pendingSignInSecondFactor"),
      setPendingResetIdentifier: setter("pendingResetIdentifier"), setResetCodeVerified: setter("resetCodeVerified"),
      setBusy: setter("busy"), setMessage: setter("message"), setError: setter("error"),
      onAccountUpdated: () => { refreshes++; },
    };
    return new Function(...Object.keys(values), `${compiled}\nreturn { ${names.join(", ")} };`)(...Object.values(values)) as Handlers;
  }
  return { state, requestInFlight, render, get refreshes() { return refreshes; } };
}

test("delayed native account creation retains its visible verification stage despite queued mode and input callbacks or duplicate taps", async () => {
  const response = deferred<{ status: string; identifier: string }>();
  let starts = 0;
  const codes: string[] = [];
  const h = fixture({
    startPasswordSignUp: async ({ identifier, password }) => { starts++; assert.equal(identifier, "fixture@example.invalid"); assert.equal(password, "fixture-password"); return response.promise; },
    attemptPasswordSignUpVerification: async ({ code }) => { codes.push(code); },
  });
  const previousRender = h.render();
  const pending = previousRender.submitPasswordAuth();
  assert.equal(h.state.busy, true);
  await previousRender.submitPasswordAuth();
  const pendingRender = h.render();
  await pendingRender.submitPasswordAuth();
  for (const callbacks of [previousRender, pendingRender]) {
    callbacks.choosePasswordMode("sign-in"); callbacks.choosePasswordMode("reset");
    callbacks.changeIdentifier("different@example.invalid"); callbacks.changePassword("different-fixture"); callbacks.changeVerificationCode("000000");
  }
  assert.equal(starts, 1);
  assert.equal(h.state.mode, "sign-up");
  assert.equal(h.state.identifier, "fixture@example.invalid");
  assert.equal(h.state.password, "fixture-password");
  assert.equal(h.state.verificationCode, "");
  response.resolve({ status: "verification_required", identifier: "fixture@example.invalid" });
  await pending;
  assert.equal(h.state.busy, false);
  assert.equal(h.state.pendingVerificationIdentifier, "fixture@example.invalid");
  assert.match(h.state.message ?? "", /verification code, then enter it here/);
  assert.equal(h.state.mode === "sign-up" && Boolean(h.state.pendingVerificationIdentifier), true, "the code field must remain visible");
  h.render().changeVerificationCode("123456");
  await h.render().submitPasswordAuth();
  assert.deepEqual(codes, ["123456"]);
  assert.equal(h.refreshes, 1);
});

test("delayed sign-in second-factor reply and verification stay in the original sign-in mode", async () => {
  const response = deferred<{ status: string }>();
  const verified = deferred<void>();
  let signIns = 0;
  const codes: string[] = [];
  const h = fixture({
    startPasswordSignIn: async () => { signIns++; return response.promise; },
    completePasswordSignInSecondFactor: async ({ code }) => { codes.push(code); return verified.promise; },
  }, { mode: "sign-in" });
  const previousRender = h.render();
  const start = previousRender.submitPasswordAuth();
  previousRender.choosePasswordMode("reset"); previousRender.choosePasswordMode("sign-up");
  response.resolve({ status: "needs_second_factor" }); await start;
  assert.equal(h.state.mode, "sign-in"); assert.equal(h.state.pendingSignInSecondFactor, true);
  h.render().changeVerificationCode("123456");
  const verificationRender = h.render();
  const verification = verificationRender.submitPasswordAuth();
  verificationRender.changeVerificationCode("654321"); verificationRender.choosePasswordMode("reset");
  await verificationRender.submitPasswordAuth();
  assert.equal(h.state.verificationCode, "123456");
  verified.resolve(); await verification;
  assert.deepEqual(codes, ["123456"]);
  assert.equal(signIns, 1); assert.equal(h.refreshes, 1);
  assert.equal(h.state.pendingSignInSecondFactor, false);
});

test("password reset keeps the verified stage, allows a deliberate retry after failure, and releases controls", async () => {
  const delivery = deferred<{ identifier: string }>();
  const verification = deferred<void>();
  const firstReset = deferred<void>();
  const resets: string[] = [];
  const h = fixture({
    startPasswordReset: async () => delivery.promise,
    verifyPasswordResetCode: async ({ code }) => { assert.equal(code, "123456"); return verification.promise; },
    completePasswordReset: async ({ password }) => { resets.push(password); if (resets.length === 1) return firstReset.promise; },
  }, { mode: "reset", password: "" });

  const start = h.render(); const sending = start.submitPasswordAuth();
  start.choosePasswordMode("sign-in"); start.changeIdentifier("other@example.invalid");
  delivery.resolve({ identifier: "fixture@example.invalid" }); await sending;
  assert.equal(h.state.mode, "reset"); assert.equal(h.state.pendingResetIdentifier, "fixture@example.invalid");
  h.render().changeVerificationCode("123456"); const verifying = h.render().submitPasswordAuth();
  h.render().choosePasswordMode("sign-up"); h.render().changeVerificationCode("000000");
  verification.resolve(); await verifying;
  assert.equal(h.state.resetCodeVerified, true);
  h.render().changePassword("fixture-new-password");
  assert.equal(h.state.resetCodeVerified, true, "editing reset password must not discard the verified stage");
  const reset = h.render().submitPasswordAuth();
  h.render().changePassword("new-queued-password"); h.render().choosePasswordMode("sign-in");
  firstReset.reject(new Error("Rejected fixture password")); await reset;
  assert.equal(h.state.resetCodeVerified, true); assert.equal(h.state.error, "Rejected fixture password");
  assert.equal(h.state.busy, false); assert.equal(h.requestInFlight.current, false);
  h.render().changePassword("fixture-retry-password"); await h.render().submitPasswordAuth();
  assert.deepEqual(resets, ["fixture-new-password", "fixture-retry-password"]);
  assert.equal(h.refreshes, 1); assert.equal(h.state.pendingResetIdentifier, null);
  h.render().choosePasswordMode("sign-in"); assert.equal(h.state.mode, "sign-in");
});

test("invalid local form validation never leaves the password panel locked; user can still change mode and edit", async () => {
  const h = fixture({ startPasswordSignUp: async () => assert.fail("invalid input must not submit") }, { password: "" });
  await h.render().submitPasswordAuth();
  assert.match(h.state.error ?? "", /at least 8 characters/);
  assert.equal(h.requestInFlight.current, false); assert.equal(h.state.busy, false);
  h.render().choosePasswordMode("sign-in"); h.render().changeIdentifier("new@example.invalid");
  assert.equal(h.state.mode, "sign-in"); assert.equal(h.state.identifier, "new@example.invalid");
});

test("actual native mode and field controls expose the pending state and route through guarded handlers", () => {
  const text = panel.getText(source);
  assert.match(text, /const requestInFlight = useRef\(false\)/);
  for (const [label, mode] of [["Password account mode: Sign in", "sign-in"], ["Password account mode: Create account", "sign-up"], ["Forgot password\\?", "reset"]]) {
    assert.match(text, new RegExp(`accessibilityLabel="${label}" accessibilityState=\\{\\{[^}]*disabled: busy \\}\\} disabled=\\{busy\\}[^>]*onPress=\\{\\(\\) => choosePasswordMode\\("${mode}"\\)\\}`));
  }
  assert.match(text, /editable=\{!busy && !waitingForVerification && !waitingForSignInSecondFactor && !waitingForResetCode\}[^\n]*onChangeText=\{changeIdentifier\}/);
  assert.match(text, /editable=\{!busy && !waitingForVerification\}[^\n]*onChangeText=\{changePassword\}/);
  assert.match(text, /editable=\{!busy\}[^\n]*onChangeText=\{changeVerificationCode\}/);
});
