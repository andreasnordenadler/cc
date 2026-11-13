import { clerkMiddleware } from "@clerk/nextjs/server";
import type { NextFetchEvent, NextRequest } from "next/server";
import { NextResponse } from "next/server";

const encodedBackslashPattern = /%5c/gi;
const decodedBackslashPattern = /\\+/g;
const canonicalPublicOrigin = "https://sidequestchess.com";
const authenticationPathPattern = /^\/sign-(?:in|up)(?:\/|$)/;

const clerkProxy = clerkMiddleware();

export function proxy(request: NextRequest, event: NextFetchEvent) {
  const { pathname } = request.nextUrl;
  const normalizedPathname = normalizeBackslashPathname(pathname);

  if (normalizedPathname !== pathname) {
    const url = request.nextUrl.clone();
    url.pathname = normalizedPathname;
    return NextResponse.redirect(url, 308);
  }

  if (authenticationPathPattern.test(pathname) && request.nextUrl.hostname.endsWith(".vercel.app")) {
    return NextResponse.redirect(new URL(`${pathname}${request.nextUrl.search}`, canonicalPublicOrigin));
  }

  // Exact stateless public reader only. Private/account routes still use Clerk.
  if (pathname === "/api/mobile/guest-solo") return NextResponse.next();

  return clerkProxy(request, event);
}

export const config = {
  matcher: ["/api/account", "/api/mobile/(.*)", "/api/analytics", "/api/community-likes", "/api/support", "/api/reports/(.*)", "/api/blocks/(.*)", "/api/groupquests/(.*)", "/api/groupquests", "/((?!_next|.*\\..*|_vercel|api|trpc).*)"],
};

function normalizeBackslashPathname(pathname: string) {
  const decodedBackslashes = pathname.replace(encodedBackslashPattern, "\\");
  const asForwardSlashes = decodedBackslashes.replace(decodedBackslashPattern, "/");
  const withoutDuplicateSlashes = asForwardSlashes.replace(/\/{2,}/g, "/");
  const withoutTrailingSlash = withoutDuplicateSlashes.length > 1
    ? withoutDuplicateSlashes.replace(/\/+$/g, "")
    : withoutDuplicateSlashes;
  return withoutTrailingSlash === "" ? "/" : withoutTrailingSlash;
}
