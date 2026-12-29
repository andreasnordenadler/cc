import assert from "node:assert/strict";
import test from "node:test";

import { publicPageViewUrl } from "../src/lib/public-web-analytics";

const origin = "https://sidequestchess.com";
const make = (overrides = {}) => publicPageViewUrl({
  eventType: "pageview",
  eventUrl: origin + "/",
  currentUrl: origin + "/",
  referrer: "",
  signedOut: true,
  ...overrides,
});

test("accepts clean public pages and origin-only referrals", () => {
  assert.equal(make(), origin + "/");
  assert.equal(make({
    eventUrl: origin + "/editorial",
    currentUrl: origin + "/editorial",
    referrer: "https://example.com/",
  }), origin + "/editorial");
  assert.equal(make({ referrer: origin + "/challenges" }), origin + "/");
});

test("drops signed-in, unknown, noncanonical, and queued views", () => {
  assert.equal(make({ signedOut: false }), null);
  assert.equal(make({ eventType: "event" }), null);
  for (const path of [
    "/proof/SYNTHETIC_PROOF_TOKEN", "/groupquests/SYNTHETIC_PRIVATE_ID",
    "/challenges/unlisted-opaque", "/challenges/community/opaque", "/account",
    "/profile", "/sign-in", "/sign-up", "/dare/SYNTHETIC_INVITE_TOKEN",
  ]) {
    assert.equal(make({ eventUrl: origin + path, currentUrl: origin + path }), null, path);
    assert.equal(make({ currentUrl: origin + path }), null, path);
  }
  assert.equal(make({ eventUrl: "https://example.com/", currentUrl: "https://example.com/" }), null);
  assert.equal(make({ eventUrl: "not a URL" }), null);
  assert.equal(make({ eventUrl: origin + "/challenges", currentUrl: origin + "/editorial" }), null);
});

test("does not send URL parameters, fragments, credentials, or private referrers", () => {
  assert.equal(make({ eventUrl: origin + "/?token=synthetic#private" }), origin + "/");
  assert.equal(make({ currentUrl: origin + "/?token=synthetic" }), null);
  assert.equal(make({ currentUrl: origin + "/#synthetic" }), null);
  for (const referrer of [
    "https://example.com/path", "https://example.com/?token=synthetic",
    "https://user:pass@example.com/", origin + "/proof/SYNTHETIC",
    origin + "/challenges?token=synthetic", origin + "/editorial#private", "not a URL",
  ]) assert.equal(make({ referrer }), null, referrer);
});
