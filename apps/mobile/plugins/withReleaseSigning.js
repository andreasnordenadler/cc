const { withAppBuildGradle } = require("expo/config-plugins");

const marker = "// SQC release signing: preserve the existing local signing and EAS credential-injection contract.";
const signingInputs = `${marker}
def expoConfig = new JsonSlurper().parse(file("../../app.json"))
def expoAndroidConfig = expoConfig.expo.android ?: [:]
def sqcReleaseCredentialsFile = file("../../credentials.json")
def sqcReleaseCredentials = sqcReleaseCredentialsFile.exists() ? new JsonSlurper().parse(sqcReleaseCredentialsFile).android?.keystore : null

def sqcReleaseStorePath = System.getenv("SQC_ANDROID_KEYSTORE_PATH") ?: sqcReleaseCredentials?.keystorePath
def sqcReleaseStoreFile = sqcReleaseStorePath ? (new File(sqcReleaseStorePath).isAbsolute() ? file(sqcReleaseStorePath) : file("../../\${sqcReleaseStorePath}")) : null
def sqcReleaseStorePassword = System.getenv("SQC_ANDROID_KEYSTORE_PASSWORD") ?: sqcReleaseCredentials?.keystorePassword
def sqcReleaseKeyAlias = System.getenv("SQC_ANDROID_KEY_ALIAS") ?: sqcReleaseCredentials?.keyAlias
def sqcReleaseKeyPassword = System.getenv("SQC_ANDROID_KEY_PASSWORD") ?: sqcReleaseCredentials?.keyPassword
def sqcEasBuild = System.getenv("EAS_BUILD") == "true"
def sqcReleaseSigningConfigured = sqcReleaseStoreFile && sqcReleaseStoreFile.exists() && sqcReleaseStorePassword && sqcReleaseKeyAlias && sqcReleaseKeyPassword`;
const releaseSigningConfig = `        release {
            if (!sqcEasBuild && sqcReleaseSigningConfigured) {
                storeFile sqcReleaseStoreFile
                storePassword sqcReleaseStorePassword
                keyAlias sqcReleaseKeyAlias
                keyPassword sqcReleaseKeyPassword
            }
        }`;
const releaseGuard = `gradle.taskGraph.whenReady { taskGraph ->
    def releaseArtifactTaskRequested = taskGraph.allTasks.any { task ->
        def normalizedTask = task.name.toLowerCase()
        normalizedTask in ["assemblerelease", "bundlerelease", "packagerelease", "installrelease"] ||
            (normalizedTask.startsWith("package") && normalizedTask.contains("release") &&
                (normalizedTask.endsWith("bundle") || normalizedTask.endsWith("apk"))) ||
            (normalizedTask.startsWith("publish") && normalizedTask.contains("release"))
    }
    if (!sqcEasBuild && !sqcReleaseSigningConfigured && releaseArtifactTaskRequested) {
        throw new GradleException("Release signing requires SQC_ANDROID_KEYSTORE_* env vars or apps/mobile/credentials.json. Refusing to build a debug-signed release APK.")
    }
}`;

function replaceExactlyOnce(source, pattern, replacement, description) {
  const matches = [...source.matchAll(new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`))];
  if (matches.length !== 1) throw new Error(`Unexpected Android template: ${description} must occur once`);
  return source.replace(pattern, replacement);
}

function applyReleaseSigning(source) {
  if (source.includes(marker)) {
    // Repeated prebuild is a no-op, but never silently accept an incomplete
    // generated guard or a release fallback to the debug key.
    if (!source.includes("import groovy.json.JsonSlurper") || !source.includes(signingInputs) || !source.includes(releaseSigningConfig) || !source.includes(releaseGuard) ||
        !source.includes("versionCode (expoAndroidConfig.versionCode as Integer)") || !source.includes("versionName expoConfig.expo.version") ||
        !/release \{\n\s*signingConfig signingConfigs\.release/.test(source) ||
        /release \{[\s\S]*?signingConfig signingConfigs\.debug/.test(source.slice(source.indexOf("    buildTypes {")))) {
      throw new Error("Incomplete generated SQC release signing configuration");
    }
    return source;
  }
  let next = replaceExactlyOnce(source, /^(def projectRoot = rootDir\.getAbsoluteFile\(\)\.getParentFile\(\)\.getAbsolutePath\(\))$/m,
    `import groovy.json.JsonSlurper\n\n$1\n\n${signingInputs}`, "project root");
  next = replaceExactlyOnce(next, /^        versionCode \d+$/m, "        versionCode (expoAndroidConfig.versionCode as Integer)", "version code");
  next = replaceExactlyOnce(next, /^        versionName "[^"]+"$/m, "        versionName expoConfig.expo.version", "version name");
  next = replaceExactlyOnce(next, /^(    signingConfigs \{\n        debug \{[\s\S]*?\n        \})\n    \}$/m,
    `$1\n${releaseSigningConfig}\n    }`, "debug signing configuration");
  next = replaceExactlyOnce(next, /^(        release \{\n)(?:            \/\/[^\n]*\n)*            signingConfig signingConfigs\.debug$/m,
    "$1            signingConfig signingConfigs.release", "generated release signing assignment");
  next = replaceExactlyOnce(next, /^(\/\/ Apply static values from `gradle\.properties`)/m,
    `${releaseGuard}\n\n$1`, "release guard location");
  return next;
}

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (config) => {
    if (config.modResults.language !== "groovy") throw new Error("Unsupported Android build.gradle language for existing SQC release signing");
    config.modResults.contents = applyReleaseSigning(config.modResults.contents);
    return config;
  });
};
module.exports.applyReleaseSigning = applyReleaseSigning;
