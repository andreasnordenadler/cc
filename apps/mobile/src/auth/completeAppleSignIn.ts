import { appleAuthResourceDiagnostic, appleAuthStep, reportAppleAuth, type AppleAuthReporter } from "./appleAuthDiagnostics";

export type AppleSignUp = {
  id?: string;
  status?: unknown;
  createdSessionId?: unknown;
  createdUserId?: unknown;
  username?: unknown;
  missingFields?: unknown;
  unverifiedFields?: unknown;
  update?: (params: { username: string }) => Promise<AppleSignUp>;
};

type AppleSignInCompletion = {
  createdSessionId?: unknown;
  setActive?: (params: { session: string }) => Promise<unknown>;
  signUp?: AppleSignUp;
};

type AppleTransferOptions = {
  randomUUID: () => string;
  onDiagnostic?: AppleAuthReporter;
};

// A transferred Apple identity can still need a Clerk username. Only update
// this pending sign-up, never an existing account, email, or verification.
async function finishAppleTransfer(signUp: AppleSignUp, { randomUUID, onDiagnostic }: AppleTransferOptions) {
  const { missingFields, unverifiedFields, id } = signUp;
  if (!id || signUp.createdUserId || signUp.createdSessionId !== null || signUp.username ||
      !Array.isArray(missingFields) || missingFields.length !== 1 || missingFields[0] !== "username" ||
      !Array.isArray(unverifiedFields) || unverifiedFields.length !== 0 || !signUp.update) {
    throw new Error("Apple sign-up needs additional verification.");
  }

  // This may be shown as the default runner name. Never derive it from
  // an Apple identifier, relay address, name, or the authentication nonce.
  const username = "player" + randomUUID().replaceAll("-", "").slice(0, 16);
  const update = signUp.update.bind(signUp);
  const updated = await appleAuthStep("clerk_sign_up", () => update({ username }), onDiagnostic);
  reportAppleAuth(onDiagnostic, appleAuthResourceDiagnostic("clerk_sign_up", updated));
  if (updated.id !== id || updated.status !== "complete") {
    throw new Error("Apple sign-up could not be completed.");
  }
  return updated.createdSessionId;
}

export async function completeAppleSignIn(
  result: AppleSignInCompletion,
  options?: AppleTransferOptions,
): Promise<"complete" | "fallback"> {
  let session = result.createdSessionId;
  if (session === null && result.signUp?.status !== "missing_requirements") return "fallback";
  if (!result.setActive) {
    throw new Error("Apple sign-in could not finish setting up your account. Try another sign-in method or contact support.");
  }

  if (session === null && result.signUp && options) {
    session = await finishAppleTransfer(result.signUp, options);
  }
  if (typeof session !== "string" || session.trim().length === 0) {
    throw new Error("Apple sign-in returned an invalid session result.");
  }
  await result.setActive({ session });
  return "complete";
}

export async function completeAppleOAuth(
  result: AppleSignInCompletion & {
    authSessionResult?: { type: string; url?: string } | null;
    signIn?: { createdSessionId?: unknown; firstFactorVerification?: { status?: unknown } | null };
  },
  options: AppleTransferOptions & { redirectUrl: string },
): Promise<"complete" | "canceled"> {
  const type = result.authSessionResult?.type;
  if (type === "cancel" || type === "dismiss") return "canceled";
  // useSSO also returns shared resources after a success without a URL,
  // before it has reloaded the sign-in. Never consume that stale state.
  const url = result.authSessionResult?.url;
  if (type !== "success" || !url || url.split(/[?#]/, 1)[0] !== options.redirectUrl) {
    throw new Error("Apple sign-in did not return the expected callback.");
  }

  // useSSO also returns a shared sign-up resource for returning users.
  // Only a successful transferable callback owns the pending sign-up.
  const transfer = result.signIn?.firstFactorVerification?.status === "transferable";
  const owner = transfer ? result.signUp : result.signIn;
  // The SDK prefers signUp.createdSessionId even when returning via signIn.
  // Never activate a stale session from a previous attempt.
  if (!owner || owner.createdSessionId !== result.createdSessionId) {
    throw new Error("Apple sign-in returned an unrelated session.");
  }
  const completion = await completeAppleSignIn({
    createdSessionId: owner.createdSessionId,
    setActive: result.setActive,
    signUp: transfer ? result.signUp : undefined,
  }, options);
  if (completion !== "complete") throw new Error("Apple sign-in did not create a session.");
  return completion;
}
