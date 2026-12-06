import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const readRepoJson = (path: string) =>
  JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"));

const IOS_PRODUCTION_IMAGE = "macos-tahoe-26.6-xcode-27.2";

test("EAS production and review iOS builds use the pinned SDK 58 compatible Xcode 27.2 image", () => {
  for (const path of ["eas.json", "apps/mobile/eas.json"]) {
    const production = readRepoJson(path).build.production;

    assert.equal(
      production.ios?.image,
      IOS_PRODUCTION_IMAGE,
      `${path} must pin the reviewed iOS image instead of following a mutable EAS default`,
    );
  }
  const review = readRepoJson("apps/mobile/eas.json").build["ios-app-review"];
  assert.equal(review.ios?.image, IOS_PRODUCTION_IMAGE);
});
