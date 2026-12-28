import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = new URL("../apps/mobile/", import.meta.url);
const requireMobile = createRequire(new URL("package.json", root));
const { withPlugins } = requireMobile("expo/config-plugins");
const attribute = "android:windowLightNavigationBar";
const appParent = "Theme.AppCompat.DayNight.NoActionBar";
type Item = { $: { name: string }; _: string };

async function applyStyles(parent = appParent, foreground = "light") {
  const app = JSON.parse(readFileSync(new URL("app.json", root), "utf8")).expo;
  const projectRoot = fileURLToPath(root);
  const navigationBar = app.plugins.find((plugin: unknown) => Array.isArray(plugin) && plugin[0] === "expo-navigation-bar");
  assert.equal(navigationBar[1].style, "light");
  navigationBar[1].style = foreground;
  const config = withPlugins({ ...app, _internal: { projectRoot } }, app.plugins);
  const other = { $: { name: "OtherTheme" }, item: [{ $: { name: attribute }, _: "false" }] };
  const theme = { $: { name: "AppTheme", parent }, item: [{ $: { name: "colorPrimary" }, _: "@color/primary" }] };
  const result = await config.mods.android.styles({
    ...config,
    modRequest: { platform: "android", projectRoot },
    modResults: { resources: { style: [theme, structuredClone(other)] } },
  });
  const [main, untouched] = result.modResults.resources.style;
  assert.deepEqual(untouched, other);
  return new Map<string, string>(main.item.map((item: Item) => [item.$.name, item._]));
}

test("Expo keeps light navigation icons without an API 27 attribute in the API 24 base theme", async () => {
  const items = await applyStyles();
  assert.equal(items.has(attribute), false);
  assert.equal(items.get("colorPrimary"), "@color/primary");
  assert.equal(items.get("android:windowLightStatusBar"), "false");
  assert.equal(items.get("expoNavigationBarHidden"), "false");
  assert.equal(items.get("android:enforceNavigationBarContrast"), "true");
  assert.equal(items.get("expoEnforceNavigationBarContrast"), "true");
});

test("the navigation compatibility plugin preserves explicit dark icons and unknown theme defaults", async () => {
  assert.equal((await applyStyles(appParent, "dark")).get(attribute), "true");
  assert.equal((await applyStyles("OtherParent")).get(attribute), "false");
});
