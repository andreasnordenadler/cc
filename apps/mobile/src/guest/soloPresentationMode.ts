export type SoloPresentationMode = "pending-auth" | "guest" | "account-unavailable" | "account";

/** Local Solo is a signed-out lane, not a fallback for a failed account read. */
export function resolveMobileSoloMode({ isLoaded, isSignedIn, accountAuthenticated }: {
  isLoaded: boolean;
  isSignedIn: boolean;
  accountAuthenticated: boolean;
}): SoloPresentationMode {
  if (!isLoaded) return "pending-auth";
  if (!isSignedIn) return "guest";
  return accountAuthenticated ? "account" : "account-unavailable";
}
