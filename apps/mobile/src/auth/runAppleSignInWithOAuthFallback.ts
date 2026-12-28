import { appleAuthResourceDiagnostic, appleAuthStep, reportAppleAuth, type AppleAuthReporter } from "./appleAuthDiagnostics";
import { AppleCredentialUnavailable } from "./startNativeAppleSignIn";

type AppleSignInCompletionState = "complete" | "canceled" | "fallback";

type AppleSignInWithOAuthFallbackParams<TNativeResult, TOAuthResult> = {
  startNative: () => Promise<TNativeResult>;
  completeNative: (result: TNativeResult) => Promise<AppleSignInCompletionState>;
  startOAuth: () => Promise<TOAuthResult>;
  completeOAuth: (result: TOAuthResult) => Promise<AppleSignInCompletionState>;
  onDiagnostic?: AppleAuthReporter;
  browserOnly?: boolean;
  onCredentialUnavailable?: () => void;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function errorRecords(value: unknown): Record<string, unknown>[] {
  if (!isRecord(value)) return [];
  const nested = Array.isArray(value.errors) ? value.errors.flatMap(errorRecords) : [];
  return [value, ...nested];
}

export function isAppleSignInCancellation(value: unknown): boolean {
  return errorRecords(value).some((record) =>
    typeof record.code === "string" && record.code.toUpperCase() === "ERR_REQUEST_CANCELED"
  );
}

function isAuthorizationInvalidRecord(value: unknown): boolean {
  // ClerkAPIResponseError puts the API code on each leaf and a generic
  // code on the wrapper. Only a specific, unmixed 403 can start a new flow.
  if (isRecord(value) && value.code === "api_response_error") {
    return value.status === 403 && Array.isArray(value.errors) && value.errors.length > 0 &&
      value.errors.every((entry) => isRecord(entry) && entry.code === "authorization_invalid" && !("errors" in entry));
  }
  const records = errorRecords(value);
  const explicitCodes = records
    .filter((record) => Object.prototype.hasOwnProperty.call(record, "code"))
    .map((record) => record.code);
  if (explicitCodes.some((code) => typeof code !== "string")) return false;
  const codes = explicitCodes.map((code) => (code as string).toLowerCase());
  if (codes.some((code) => code !== "authorization_invalid")) return false;
  if (codes.includes("authorization_invalid")) return true;

  const messages = records.flatMap((record) => [record.message, record.longMessage, record.long_message])
    .filter((candidate): candidate is string => typeof candidate === "string");

  return messages.some((message) => message.trim().toLowerCase() === "you are not authorized to perform this request");
}

export async function runAppleSignInWithOAuthFallback<TNativeResult, TOAuthResult>({
  startNative,
  completeNative,
  startOAuth,
  completeOAuth,
  onDiagnostic,
  browserOnly,
  onCredentialUnavailable,
}: AppleSignInWithOAuthFallbackParams<TNativeResult, TOAuthResult>): Promise<"native" | "oauth" | "canceled" | "unavailable"> {
  const runOAuth = async (): Promise<"oauth" | "canceled"> => {
    const oauthResult = await appleAuthStep("oauth_flow", startOAuth, onDiagnostic);
    reportAppleAuth(onDiagnostic, { stage: "oauth_flow", outcome: "returned" });
    if (isRecord(oauthResult)) {
      if (oauthResult.signIn) reportAppleAuth(onDiagnostic, appleAuthResourceDiagnostic("clerk_sign_in", oauthResult.signIn));
      if (oauthResult.signUp) reportAppleAuth(onDiagnostic, appleAuthResourceDiagnostic("clerk_sign_up", oauthResult.signUp));
    }
    const completion = await appleAuthStep("oauth_activation", () => completeOAuth(oauthResult), onDiagnostic);
    reportAppleAuth(onDiagnostic, { stage: "oauth_activation", outcome: completion === "complete" ? "complete" : "returned" });
    return completion === "complete" ? "oauth" : "canceled";
  };
  if (browserOnly) return runOAuth();

  let nativeResult: TNativeResult;
  try {
    nativeResult = await startNative();
  } catch (caught) {
    if (caught instanceof AppleCredentialUnavailable) {
      if (!onCredentialUnavailable) throw caught.original;
      onCredentialUnavailable();
      return "unavailable";
    }
    if (!isAuthorizationInvalidRecord(caught)) throw caught;

    return runOAuth();
  }

  const nativeCompletion = await appleAuthStep("native_activation", () => completeNative(nativeResult), onDiagnostic);
  reportAppleAuth(onDiagnostic, { stage: "native_activation", outcome: nativeCompletion === "complete" ? "complete" : "returned" });
  if (nativeCompletion === "complete") return "native";
  if (nativeCompletion === "canceled") return "canceled";

  return runOAuth();
}
