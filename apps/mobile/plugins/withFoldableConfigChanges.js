const { AndroidConfig, withAndroidManifest } = require("expo/config-plugins");

function addSmallestScreenSize(manifest) {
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

module.exports = function withFoldableConfigChanges(config) {
  return withAndroidManifest(config, (config) => {
    config.modResults = addSmallestScreenSize(config.modResults);
    return config;
  });
};

module.exports.addSmallestScreenSize = addSmallestScreenSize;
