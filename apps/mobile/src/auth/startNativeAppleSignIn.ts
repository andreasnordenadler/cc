import type { AppleSignUp } from "./completeAppleSignIn";
import { appleAuthResourceDiagnostic, appleAuthStep, reportAppleAuth, type AppleAuthReporter } from "./appleAuthDiagnostics";

// Only the platform sheet can signal this condition. A Clerk exchange or
// activation error must not be reinterpreted as a missing native credential.
export class AppleCredentialUnavailable extends Error {
  constructor(readonly original: unknown) {
    super("Apple did not provide a native sign-in credential.");
  }
}

type AppleCredential = { identityToken?: unknown };
type ClerkSignInResult = {
  createdSessionId?: unknown;
  status?: unknown;
  firstFactorVerification?: { status?: unknown } | null;
};
type NativeAppleSignInParams = {
  requestCredential: () => Promise<AppleCredential>;
  createSignIn: (params: { strategy: "oauth_token_apple"; token: string }) => Promise<ClerkSignInResult>;
  createSignUp: (params: { transfer: true }) => Promise<AppleSignUp>;
  setActive?: (params: { session: string }) => Promise<unknown>;
  onDiagnostic?: AppleAuthReporter;
};
type NativeAppleSignInResult = {
  signUp?: AppleSignUp;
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
  let credential: AppleCredential;
  try {
    credential = await appleAuthStep("apple_credential", requestCredential, onDiagnostic);
  } catch (error) {
    // Closing iOS's Apple Account prompt can return UNKNOWN. Never treat
    // this as consent to start a second authorization automatically.
    if (error && typeof error === "object" && "code" in error && !("errors" in error) &&
        (error.code === "ERR_REQUEST_UNKNOWN" || error.code === "ERR_REQUEST_NOT_HANDLED")) {
      throw new AppleCredentialUnavailable(error);
    }
    throw error;
  }
  if (typeof credential.identityToken !== "string" || credential.identityToken.trim().length === 0) {
    throw new Error("No identity token received from Apple Sign-In.");
  }
  reportAppleAuth(onDiagnostic, { stage: "apple_credential", outcome: "complete" });
  const token = credential.identityToken;
  const signInResult = await appleAuthStep("clerk_sign_in", () => createSignIn({ strategy: "oauth_token_apple", token }), onDiagnostic);
  reportAppleAuth(onDiagnostic, appleAuthResourceDiagnostic("clerk_sign_in", signInResult));
  if (signInResult.firstFactorVerification?.status === "transferable") {
    const signUpResult = await appleAuthStep("clerk_sign_up", () => createSignUp({ transfer: true }), onDiagnostic);
    reportAppleAuth(onDiagnostic, appleAuthResourceDiagnostic("clerk_sign_up", signUpResult));
    return { createdSessionId: requireSessionId(signUpResult.createdSessionId), signUp: signUpResult, setActive };
  }
  return { createdSessionId: requireSessionId(signInResult.createdSessionId), setActive };
}
