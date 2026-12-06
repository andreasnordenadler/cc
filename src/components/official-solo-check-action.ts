"use client";

import { useSyncExternalStore } from "react";
import { checkActiveChallengeWithResult } from "@/app/actions";
import { createRecoverableSoloCheckAction } from "@/lib/solo-check-result";

const recoverableOfficialCheckAction = createRecoverableSoloCheckAction(checkActiveChallengeWithResult);
const subscribeHydration = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

// Keep the direct server action for the SSR/initial hydration form, which can
// be submitted before JS loads. Once hydrated, catch client transport errors.
export function useOfficialSoloCheckAction() {
  const hydrated = useSyncExternalStore(subscribeHydration, getClientSnapshot, getServerSnapshot);
  return hydrated ? recoverableOfficialCheckAction : checkActiveChallengeWithResult;
}
