import { createGuestSoloHandler } from "@/lib/guest-solo-http";

export const runtime = "nodejs";
export const maxDuration = 30;
// New stateless public-game reader; account/private APIs retain their own auth.
export const POST = createGuestSoloHandler();
