import type { GuestSoloState } from "./guestSolo";

// The bundled offline catalogue is deliberately smaller than the guest ledger.
// Missing metadata must not be interpreted as missing saved progress.
export function projectGuestSoloCatalogueProgress<T extends { id: string }>(state: GuestSoloState, challenges: readonly T[]) {
  const active = challenges.find(challenge => challenge.id === state.active?.challengeId) ?? null;
  const unlocked = challenges.filter(challenge => state.completed[challenge.id]);
  const completedCount = Object.keys(state.completed).length;
  return {
    active,
    activeUnavailable: state.active !== null && active === null,
    unlocked,
    completedCount,
    unavailableCompletedCount: completedCount - unlocked.length,
  };
}
