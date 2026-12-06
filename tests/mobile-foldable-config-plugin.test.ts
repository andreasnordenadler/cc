import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const { addSmallestScreenSize } = require("../apps/mobile/plugins/withFoldableConfigChanges.js");

const originalFlags = "keyboard|keyboardHidden|orientation|screenSize|screenLayout|uiMode";
const key = "android:configChanges";

function manifestWithMainActivity(changes?: string) {
  return {
    manifest: {
      "uses-permission": [{ $: { "android:name": "android.permission.INTERNET" } }],
      application: [{
        $: { "android:allowBackup": "false" },
        activity: [
          { $: { "android:name": ".OtherActivity", [key]: "orientation" } },
          { $: { "android:name": ".MainActivity", "android:exported": "true", ...(changes ? { [key]: changes } : {}) } },
        ],
      }],
    },
  };
}

test("foldable config plugin appends only the proven flag to MainActivity", () => {
  const manifest = manifestWithMainActivity(originalFlags);
  const expected = structuredClone(manifest);
  expected.manifest.application[0].activity[1].$[key] = `${originalFlags}|smallestScreenSize`;

  assert.equal(addSmallestScreenSize(manifest), manifest);
  assert.deepEqual(manifest, expected);
  addSmallestScreenSize(manifest);
  assert.deepEqual(manifest, expected);
});

test("foldable config plugin preserves an existing flag and supports missing configChanges", () => {
  const existing = manifestWithMainActivity(`smallestScreenSize|${originalFlags}`);
  const expected = structuredClone(existing);
  addSmallestScreenSize(existing);
  assert.deepEqual(existing, expected);

  const missing = manifestWithMainActivity();
  addSmallestScreenSize(missing);
  assert.equal(missing.manifest.application[0].activity[1].$[key], "smallestScreenSize");
});

test("Expo app config registers the foldable manifest plugin", () => {
  const app = JSON.parse(readFileSync(new URL("../apps/mobile/app.json", import.meta.url), "utf8"));
  assert.equal(app.expo.plugins.filter((plugin: string) => plugin === "./plugins/withFoldableConfigChanges").length, 1);
});
