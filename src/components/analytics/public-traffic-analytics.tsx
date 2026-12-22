"use client";

import { useAuth } from "@clerk/nextjs";
import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";
import { useCallback, useLayoutEffect, useRef } from "react";
import { publicPageViewUrl } from "@/lib/public-web-analytics";

export default function PublicTrafficAnalytics() {
  const { isLoaded, isSignedIn } = useAuth();
  const signedOut = isLoaded && isSignedIn === false;
  const signedOutRef = useRef(false);

  useLayoutEffect(() => {
    signedOutRef.current = signedOut;
    return () => { signedOutRef.current = false; };
  }, [signedOut]);

  const beforeSend = useCallback((event: BeforeSendEvent) => {
    const url = publicPageViewUrl({
      eventType: event.type,
      eventUrl: event.url,
      currentUrl: window.location.href,
      referrer: document.referrer,
      signedOut: signedOutRef.current,
    });
    return url ? { ...event, url } : null;
  }, []);

  if (!signedOut || typeof window === "undefined") return null;
  // Browser loads analytics only on the canonical production origin and when
  // the current document qualifies. The callback remains a fail-closed gate
  // after client-side navigation or a change of sign-in state.
  const currentUrl = window.location.href;
  if (!publicPageViewUrl({
    eventType: "pageview",
    eventUrl: currentUrl,
    currentUrl,
    referrer: document.referrer,
    signedOut,
  })) return null;

  return <Analytics beforeSend={beforeSend} debug={false} />;
}
