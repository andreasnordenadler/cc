"use client";

import { useSyncExternalStore } from "react";

const subscribeToHydration = () => () => {};

type ProofTimeProps = {
  value?: string;
  fallback?: string;
  mode?: "date" | "dateTime";
};

export default function ProofTime({
  value,
  fallback = "Recorded by the suspicious little verifier",
  mode = "dateTime",
}: ProofTimeProps) {
  // Use one stable server snapshot until the viewer's locale and time zone are available.
  const label = useSyncExternalStore(
    subscribeToHydration,
    () => formatProofTime(value, fallback, mode),
    () => formatProofTime(value, fallback, mode, "UTC", "en-US"),
  );

  return <>{label}</>;
}

function formatProofTime(value: string | undefined, fallback: string, mode: "date" | "dateTime", timeZone?: string, locale?: string) {
  if (!value) return fallback;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;

  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(mode === "dateTime" ? { hour: "2-digit" as const, minute: "2-digit" as const, timeZoneName: "short" as const } : {}),
    ...(timeZone ? { timeZone } : {}),
  }).format(date);
}
