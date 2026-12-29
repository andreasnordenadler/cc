const SITE_ORIGIN = "https://sidequestchess.com";

// Explicitly named editorial/catalogue pages only. Never infer eligibility from
// a URL prefix, since a future route may contain an invitation or private ID.
const PUBLIC_PATHS = new Set([
  "/",
  "/challenges",
  "/challenges/community",
  "/groupquests/public",
  "/scoreboard",
  "/badges",
  "/support",
  "/terms",
  "/editorial",
  "/challenges/finish-any-game",
  "/challenges/knights-before-coffee",
  "/challenges/bishop-field-trip",
  "/challenges/no-castle-club",
  "/challenges/early-king-walk",
  "/challenges/queen-never-heard-of-her",
]);

function absoluteUrl(raw: string): URL | null {
  try {
    const url = new URL(raw);
    return url.username || url.password ? null : url;
  } catch {
    return null;
  }
}

function isSafeReferrer(raw: string): boolean {
  if (!raw) return true;
  const url = absoluteUrl(raw);
  if (!url || url.search || url.hash) return false;
  if (url.origin === SITE_ORIGIN) return PUBLIC_PATHS.has(url.pathname);
  // Only process a cross-site referrer when the browser supplied its origin
  // alone. Do not send an external path that could identify the visitor.
  return (url.protocol === "https:" || url.protocol === "http:") && url.pathname === "/";
}

export function publicPageViewUrl({
  eventType,
  eventUrl,
  currentUrl,
  referrer,
  signedOut,
}: {
  eventType: string;
  eventUrl: string;
  currentUrl: string;
  referrer: string;
  signedOut: boolean;
}): string | null {
  if (eventType !== "pageview" || !signedOut || !isSafeReferrer(referrer)) return null;

  const page = absoluteUrl(eventUrl);
  const current = absoluteUrl(currentUrl);
  if (!page || !current || page.origin !== SITE_ORIGIN || current.origin !== SITE_ORIGIN) return null;
  if (page.pathname !== current.pathname || !PUBLIC_PATHS.has(page.pathname)) return null;
  // Even a sanitized event body could still have a same-origin HTTP Referer
  // containing today's query. Skip such a page instead of transmitting it.
  if (current.search || current.hash) return null;

  return new URL(page.pathname, SITE_ORIGIN).href;
}
