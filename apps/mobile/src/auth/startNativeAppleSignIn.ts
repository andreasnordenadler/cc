import { appleAuthResourceDiagnostic, appleAuthStep, reportAppleAuth, type AppleAuthReporter } from "./appleAuthDiagnostics";

type AppleCredential = { identityToken?: unknown };
type ClerkSignInResult = {
  createdSessionId?: unknown;
  status?: unknown;
  firstFactorVerification?: { status?: unknown } | null;
};
type ClerkSignUpResult = {
  createdSessionId?: unknown;
  status?: unknown;
  missingFields?: unknown;
  unverifiedFields?: unknown;
};
type NativeAppleSignInParams = {
  requestCredential: () => Promise<AppleCredential>;
  createSignIn: (params: { strategy: "oauth_token_apple"; token: string }) => Promise<ClerkSignInResult>;
  createSignUp: (params: { transfer: true }) => Promise<ClerkSignUpResult>;
  setActive?: (params: { session: string }) => Promise<unknown>;
  onDiagnostic?: AppleAuthReporter;
};
type NativeAppleSignInResult = {
  createdSessionId: string | null;
  setActive?: (params: { session: string }) => Promise<unknown>;
};
function requireSessionId(value: unknown): string | null {
  if (value === null) return null;
  if (typeof value === "string" && value.trim().length > 0) return value;
  throw new Error("Apple sign-in returned an invalid session result.");
}
export async function startNativeAppleSignIn({
  requestCredential, createSignIn, createSignUp, setActive, onDiagnostic,
}: NativeAppleSignInParams): Promise<NativeAppleSignInResult> {
  // Preserve Apple's cancellation/error object; diagnostics never receive it.
  const credential = await appleAuthStep("apple_credential", requestCredential, onDiagnostic);
  if (typeof credential.identityToken !== "string" || credential.identityToken.length === 0) {
    throw new Error("No identity token received from Apple Sign-In.");
  }
  reportAppleAuth(onDiagnostic, { stage: "apple_credential", outcome: "complete" });
  const token = credential.identityToken;
  const signInResult = await appleAuthStep("clerk_sign_in", () => createSignIn({ strategy: "oauth_token_apple", token }), onDiagnostic);
  reportAppleAuth(onDiagnostic, appleAuthResourceDiagnostic("clerk_sign_in", signInResult));
  if (signInResult.firstFactorVerification?.status === "transferable") {
    const signUpResult = await appleAuthStep("clerk_sign_up", () => createSignUp({ transfer: true }), onDiagnostic);
    reportAppleAuth(onDiagnostic, appleAuthResourceDiagnostic("clerk_sign_up", signUpResult));
    return { createdSessionId: requireSessionId(signUpResult.createdSessionId), setActive };
  }
  return { createdSessionId: requireSessionId(signInResult.createdSessionId), setActive };
}
