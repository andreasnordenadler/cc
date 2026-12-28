export type AppleAuthStage = "apple_credential" | "clerk_sign_in" | "clerk_sign_up" | "native_activation" | "oauth_flow" | "oauth_activation";
export type AppleAuthDiagnostic = {
  stage: AppleAuthStage;
  outcome: "started" | "complete" | "returned" | "failed";
  status?: string;
  verification?: string;
  missingFields?: string[];
  unverifiedFields?: string[];
  sessionCreated?: boolean;
  code?: string;
};
export type AppleAuthReporter = (event: AppleAuthDiagnostic) => void;
const statuses = new Set(["needs_identifier", "needs_first_factor", "needs_second_factor", "needs_new_password", "missing_requirements", "complete", "abandoned", "verified", "unverified", "transferable", "expired", "failed"]);
const fields = new Set(["username", "email_address", "phone_number", "first_name", "last_name", "password", "legal_accepted", "web3_wallet", "captcha"]);
function record(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? value as Record<string, unknown> : {};
}
function status(value: unknown): string | undefined {
  return typeof value === "string" && statuses.has(value) ? value : undefined;
}
function fieldNames(value: unknown): string[] | undefined {
  return Array.isArray(value) ? [...new Set(value.filter((v): v is string => typeof v === "string" && fields.has(v)))] : undefined;
}
// Construct every field explicitly. Never forward provider objects, messages,
// session/Apple IDs, tokens, email addresses or metadata to diagnostics.
export function appleAuthResourceDiagnostic(stage: AppleAuthStage, value: unknown): AppleAuthDiagnostic {
  const resource = record(value);
  const event: AppleAuthDiagnostic = { stage, outcome: "returned", sessionCreated: typeof resource.createdSessionId === "string" && resource.createdSessionId.trim().length > 0 };
  const resourceStatus = status(resource.status);
  const verification = status(record(resource.firstFactorVerification).status);
  const missing = fieldNames(resource.missingFields);
  const unverified = fieldNames(resource.unverifiedFields);
  if (resourceStatus) event.status = resourceStatus;
  if (verification) event.verification = verification;
  if (missing) event.missingFields = missing;
  if (unverified) event.unverifiedFields = unverified;
  return event;
}
export function reportAppleAuth(reporter: AppleAuthReporter | undefined, event: AppleAuthDiagnostic): void {
  try { reporter?.(event); } catch { /* Diagnostics must never change authentication. */ }
}

const errorCodes = new Set(["ERR_REQUEST_CANCELED", "ERR_REQUEST_FAILED", "ERR_REQUEST_NOT_HANDLED", "ERR_REQUEST_NOT_INTERACTIVE", "ERR_REQUEST_UNKNOWN", "authorization_invalid", "network_error", "api_response_error", "form_identifier_not_found", "form_password_incorrect", "form_param_missing", "form_param_nil", "form_param_format_invalid", "form_username_invalid_character", "form_username_taken", "external_account_exists", "oauth_access_denied", "oauth_token_invalid", "oauth_token_expired", "session_exists", "too_many_requests"]);
export function appleAuthFailureDiagnostic(stage: AppleAuthStage, error: unknown): AppleAuthDiagnostic {
  const top = record(error);
  const nested = Array.isArray(top.errors) ? top.errors.slice(0, 5).map(record) : [];
  const candidates = top.code === "api_response_error" ? [...nested, top] : [top, ...nested];
  const code = candidates.map((entry) => entry.code).find((value): value is string => typeof value === "string" && errorCodes.has(value));
  return { stage, outcome: "failed", code: code ?? "unknown" };
}
export async function appleAuthStep<T>(stage: AppleAuthStage, operation: () => Promise<T>, reporter?: AppleAuthReporter): Promise<T> {
  reportAppleAuth(reporter, { stage, outcome: "started" });
  try { return await operation(); } catch (error) {
    reportAppleAuth(reporter, appleAuthFailureDiagnostic(stage, error));
    throw error;
  }
}

const stages = new Set<unknown>(["apple_credential", "clerk_sign_in", "clerk_sign_up", "native_activation", "oauth_flow", "oauth_activation"]);
export function appleAuthSupportReference(events: readonly unknown[]): string {
  const references = events.slice(-24).flatMap((value) => {
    const event = record(value);
    if (!stages.has(event.stage) || !["complete", "returned", "failed"].includes(String(event.outcome))) return [];
    const safe = appleAuthResourceDiagnostic(event.stage as AppleAuthStage, event);
    const parts = [event.stage, event.outcome];
    if (safe.status) parts.push(safe.status);
    const verification = status(event.verification);
    if (verification) parts.push(verification);
    if (safe.missingFields?.length) parts.push(`missing=${safe.missingFields.join(",")}`);
    if (safe.unverifiedFields?.length) parts.push(`unverified=${safe.unverifiedFields.join(",")}`);
    if (typeof event.sessionCreated === "boolean") parts.push(`session=${event.sessionCreated ? "yes" : "no"}`);
    if (typeof event.code === "string" && (errorCodes.has(event.code) || event.code === "unknown")) parts.push(event.code);
    return [parts.join("/")];
  });
  return `Apple: ${references.join(" > ") || "no_stage"}`.slice(0, 1200);
}
