import { AndroidConfig, withAndroidManifest } from "expo/config-plugins";
import withCompatibleNavigationBar from "./withCompatibleNavigationBar.js";

export function addSmallestScreenSize(manifest) {
  const activity = AndroidConfig.Manifest.getMainActivityOrThrow(manifest);
  const key = "android:configChanges";
  const changes = activity.$[key] || "";

  // Keep the existing React Native activity alive when a fold changes the
  // smallest available screen width, avoiding a reload of the JS surface.
  if (!changes.split("|").includes("smallestScreenSize")) {
    activity.$[key] = changes ? `${changes}|smallestScreenSize` : "smallestScreenSize";
  }

  return manifest;
}

export default function withFoldableConfigChanges(config) {
  return withAndroidManifest(withCompatibleNavigationBar(config), (config) => {
    config.modResults = addSmallestScreenSize(config.modResults);
    return config;
  });
}
