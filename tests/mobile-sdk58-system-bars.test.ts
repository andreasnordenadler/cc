import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";

const config = JSON.parse(readFileSync(new URL("../apps/mobile/app.json", import.meta.url), "utf8")).expo;
const mobilePackage = JSON.parse(readFileSync(new URL("../apps/mobile/package.json", import.meta.url), "utf8"));

test("SDK 58 uses supported native system-bar and dark-appearance configuration", () => {
  const requireMobile = createRequire(new URL("../apps/mobile/package.json", import.meta.url));
  const matrix = requireMobile("expo/bundledNativeModules.json");
  for (const name of ["expo-status-bar", "expo-navigation-bar", "expo-system-ui"]) {
    assert.equal(mobilePackage.dependencies[name], matrix[name]);
  }
  assert.equal(config.userInterfaceStyle, "dark");
  assert.equal(Object.hasOwn(config, "androidStatusBar"), false);
  assert.equal(Object.hasOwn(config, "androidNavigationBar"), false);
  for (const name of ["expo-status-bar", "expo-navigation-bar"]) {
    assert.deepEqual(config.plugins.find((plugin: unknown) => Array.isArray(plugin) && plugin[0] === name), [name, { hidden: false, style: "light" }]);
  }
});

test("SDK 58 generated Android release configuration preserves the existing signing contract", () => {
  const requireMobile = createRequire(new URL("../apps/mobile/package.json", import.meta.url));
  const { applyReleaseSigning } = requireMobile("./plugins/withReleaseSigning.js");
  const generated = readFileSync(new URL("../apps/mobile/android/app/build.gradle", import.meta.url), "utf8");
  assert.ok(config.plugins.includes("./plugins/withReleaseSigning"));
  assert.equal(applyReleaseSigning(generated), generated);
  assert.match(generated, /versionCode \(expoAndroidConfig.versionCode as Integer\)/);
  assert.match(generated, /versionName expoConfig.expo.version/);
  assert.match(generated, /release \{\n\s*signingConfig signingConfigs\.release/);
  assert.equal([...generated.matchAll(/signingConfig signingConfigs\.debug/g)].length, 1);
  assert.throws(() => applyReleaseSigning(generated.replace("signingConfig signingConfigs.release", "signingConfig signingConfigs.debug")), /Incomplete generated/);
});
