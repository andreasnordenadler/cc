import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const readRepoFile = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const resolvedVersions = (lockfile: string, packageName: string) => {
  const packages = lockfile.slice(lockfile.indexOf("\npackages:\n"), lockfile.indexOf("\nsnapshots:\n"));
  assert.ok(packages.startsWith("\npackages:\n"), "missing lockfile package declarations");
  const escaped = packageName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return [...new Set([...packages.matchAll(new RegExp(`^  ["']?${escaped}@([^"':\\s]+)["']?:$`, "gm"))].map((match) => match[1]))].sort();
};

test("mobile release dependencies resolve newly disclosed uuid and tar vulnerabilities", () => {
  const workspace = readRepoFile("pnpm-workspace.yaml");
  const lockfile = readRepoFile("pnpm-lock.yaml");

  const mappingFor = (source: string, section: string) => {
    const lines = source.split("\n");
    const start = lines.findIndex((line) => line === `${section}:`);
    assert.notEqual(start, -1, `missing ${section} mapping`);
    const entries = new Map<string, string>();
    for (const line of lines.slice(start + 1)) {
      if (line && !line.startsWith(" ")) break;
      const match = line.match(/^  (.+?):\s*["']?([^"']+?)["']?\s*$/);
      if (match) entries.set(match[1], match[2]);
    }
    return entries;
  };
  const snapshotFor = (packagePattern: RegExp) => {
    const snapshots = lockfile.slice(lockfile.indexOf("\nsnapshots:\n") + "\nsnapshots:\n".length);
    const startMatch = snapshots.match(packagePattern);
    assert.ok(startMatch?.index !== undefined, `missing snapshot matching ${packagePattern}`);
    const start = startMatch.index;
    const next = snapshots.slice(start + 1).search(/\n  \S[^\n]*:\n/);
    return snapshots.slice(start, next === -1 ? undefined : start + 1 + next);
  };

  const overrides = mappingFor(workspace, "overrides");
  assert.equal(overrides.get("uuid@<11.1.1"), "11.1.1");
  assert.equal(overrides.get("tar@<7.5.24"), "7.5.24");

  assert.deepEqual(resolvedVersions(lockfile, "uuid"), ["11.1.1"]);
  // SDK 58's CLI no longer resolves the vulnerable tar dependency at all.
  // Keep the existing override for future reintroduction and verify absence.
  assert.deepEqual(resolvedVersions(lockfile, "tar"), []);
  assert.match(snapshotFor(/^  jayson@[^\n]*:\n/m), /^      uuid: 11\.1\.1$/m);
  assert.doesNotMatch(snapshotFor(/^  xcode@4\.0\.0:\n/m), /^      uuid:/m);
  assert.doesNotMatch(snapshotFor(/^  '@expo\/cli@58\.1\.23[^\n]*':\n/m), /^      tar:/m);
});

test("mobile release audit patches available fixes and narrowly accepts only Metro image parser advisories", () => {
  const packageJson = JSON.parse(readRepoFile("package.json"));
  const workspace = readRepoFile("pnpm-workspace.yaml");
  const lockfile = readRepoFile("pnpm-lock.yaml");
  const releaseScript = readRepoFile("scripts/mobile-release.mjs");

  assert.equal(packageJson.dependencies.next, "16.4.1");
  assert.equal(packageJson.devDependencies["eslint-config-next"], "16.4.1");
  assert.match(workspace, /^  '@xmldom\/xmldom@>=0\.7\.0 <0\.8\.15': "0\.8\.15"$/m);
  assert.match(workspace, /^  '@xmldom\/xmldom@>=0\.9\.0 <0\.9\.12': "0\.9\.12"$/m);
  assert.match(workspace, /^  js-yaml@>=3\.0\.0 <3\.15\.2: "3\.15\.2"$/m);
  assert.match(workspace, /^  js-yaml@>=4\.0\.0 <4\.3\.2: "4\.3\.2"$/m);
  assert.match(workspace, /^  nanoid@<3\.3\.18: "3\.3\.18"$/m);
  assert.match(workspace, /^  sharp@<0\.35\.5: "0\.35\.5"$/m);
  assert.match(workspace, /^  brace-expansion: "5\.0\.11"$/m);
  assert.match(workspace, /^  undici: "6\.29\.1"$/m);
  assert.match(workspace, /^  ws: "8\.23\.0"$/m);
  assert.match(workspace, /^  cross-spawn@>=7\.0\.0 <7\.1\.1: "7\.1\.1"$/m);
  assert.match(workspace, /^  node-forge@<1\.4\.1: "1\.4\.1"$/m);
  assert.match(workspace, /^  zod@>=4\.0\.0 <4\.6\.6: "4\.6\.6"$/m);
  assert.match(workspace, /^  shell-quote: "1\.11\.0"$/m);
  assert.match(workspace, /^  source-map-js@<1\.2\.2: "1\.2\.2"$/m);
  assert.match(workspace, /^  compression@<1\.8\.2: "1\.8\.2"$/m);
  assert.deepEqual(resolvedVersions(lockfile, "@xmldom/xmldom"), ["0.8.15", "0.9.12"]);
  assert.deepEqual(resolvedVersions(lockfile, "js-yaml"), ["4.3.2"]);
  assert.deepEqual(resolvedVersions(lockfile, "nanoid"), ["3.3.18"]);
  assert.deepEqual(resolvedVersions(lockfile, "undici"), []);
  for (const [name, version] of Object.entries({ sharp: "0.35.5", "brace-expansion": "5.0.11", ws: "8.23.0", "cross-spawn": "7.1.1", "node-forge": "1.4.1", zod: "4.6.6", "shell-quote": "1.11.0", "source-map-js": "1.2.2", compression: "1.8.2" })) {
    assert.deepEqual(resolvedVersions(lockfile, name), [version]);
  }

  assert.match(releaseScript, /run\("node", \["scripts\/check-production-audit\.mjs"\]\)/);
  assert.doesNotMatch(releaseScript, /pnpm[^\n]+audit/);
  assert.doesNotMatch(releaseScript, /--ignore/);
});

test("Android release entry points use the stable Homebrew Java 17 symlink", () => {
  for (const script of [
    "scripts/mobile-release.mjs",
    "scripts/mobile-store-android.mjs",
    "scripts/check-mobile-release-candidate.mjs",
  ]) {
    const source = readRepoFile(script);
    assert.match(source, /\/opt\/homebrew\/opt\/openjdk@17/);
    assert.doesNotMatch(source, /\/opt\/homebrew\/Cellar\/openjdk@17\/[^"']+/);
  }
});

test("Android signing stays fail-closed for direct and umbrella artifact tasks without blocking release lint", () => {
  const source = readRepoFile("apps/mobile/android/app/build.gradle");

  assert.match(source, /gradle\.taskGraph\.whenReady/);
  assert.match(source, /taskGraph\.allTasks\.any/);
  assert.match(source, /releaseArtifactTaskRequested/);
  for (const task of ["assemblerelease", "bundlerelease", "packagerelease", "installrelease"]) {
    assert.match(source, new RegExp(`"${task}"`));
  }
  assert.match(source, /startsWith\("package"\).*contains\("release"\)[\s\S]*endsWith\("bundle"\).*endsWith\("apk"\)/);
  assert.match(source, /startsWith\("publish"\).*contains\("release"\)/);
  assert.match(source, /if \(!sqcEasBuild && !sqcReleaseSigningConfigured && releaseArtifactTaskRequested\)[\s\S]*Refusing to build a debug-signed release APK/);
});

test("hosted installs use an installable pnpm release whose audit client supports the registry bulk advisory endpoint", () => {
  const packageJson = JSON.parse(readRepoFile("package.json"));
  assert.equal(packageJson.packageManager, "pnpm@11.11.0");

  for (const workflow of [".github/workflows/ci.yml", ".github/workflows/mobile-release-gate.yml"]) {
    const source = readRepoFile(workflow);
    const pinnedVersions = [...source.matchAll(/version:\s*(\d+\.\d+\.\d+)/g)].map((match) => match[1]);

    assert.ok(pinnedVersions.length > 0, `${workflow} must pin pnpm`);
    assert.deepEqual(
      [...new Set(pinnedVersions)],
      ["11.11.0"],
      `${workflow} must use installable pnpm 11 so the release audit does not call retired npm endpoints`,
    );
  }
});

test("mobile release workflow installs only supported Android SDK packages", () => {
  const source = readRepoFile(".github/workflows/mobile-release-gate.yml");
  const androidSetupPackageLines = [...source.matchAll(
    /uses: android-actions\/setup-android@v3\n\s+with:\n\s+packages:\s*([^\n]+)/g,
  )].map((match) => match[1]?.trim());

  assert.match(source, /uses: actions\/setup-java@v5/);
  assert.doesNotMatch(source, /uses: actions\/setup-java@v4/);
  assert.deepEqual(androidSetupPackageLines, ["platform-tools", "platform-tools"]);
  assert.doesNotMatch(source, /packages: tools platform-tools/);
});

test("pull-request release gate validates iOS and Android native generation without credentials", () => {
  const source = readRepoFile(".github/workflows/mobile-release-gate.yml");
  const releaseScript = readRepoFile("scripts/mobile-release.mjs");
  const pullRequestPaths = source.slice(source.indexOf("    paths:"), source.indexOf("  workflow_dispatch:"));
  const pullRequestJob = source.slice(source.indexOf("  mobile-release-gate:"), source.indexOf("  ios-release-runtime-gate:"));

  assert.match(pullRequestPaths, /scripts\/check-ios-generated-project\.mjs/);

  assert.match(pullRequestJob, /expo prebuild --platform ios --no-install/);
  assert.match(pullRequestJob, /expo prebuild --platform android --no-install/);
  assert.match(pullRequestJob, /Generate iOS project from Expo config \(unsigned source gate\)/);

  const iosPrebuildIndex = pullRequestJob.indexOf("expo prebuild --platform ios --no-install");
  const iosVerificationIndex = pullRequestJob.indexOf("node scripts/check-ios-generated-project.mjs");
  const iosCleanupIndex = pullRequestJob.indexOf("rmSync('apps/mobile/ios', { recursive: true, force: true })");
  const androidPrebuildIndex = pullRequestJob.indexOf("expo prebuild --platform android --no-install");
  const initialDoctorIndex = pullRequestJob.indexOf("pnpm mobile:doctor");
  const generatedReleaseCheckIndex = pullRequestJob.indexOf(
    "node scripts/mobile-release.mjs --skip-build --skip-doctor",
  );
  assert.ok(
    initialDoctorIndex < iosPrebuildIndex &&
      iosPrebuildIndex < iosVerificationIndex &&
      iosVerificationIndex < iosCleanupIndex &&
      iosCleanupIndex < androidPrebuildIndex &&
      androidPrebuildIndex < generatedReleaseCheckIndex,
    "Expo Doctor must run on managed source before generated native projects, then the generated release check must reuse that result",
  );
  assert.match(releaseScript, /const shouldSkipDoctor = args\.has\("--skip-doctor"\)/);
  assert.match(releaseScript, /if \(!shouldSkipDoctor\) \{\s*run\("pnpm", \["mobile:doctor"\]\);\s*\}/);
  assert.doesNotMatch(
    pullRequestJob,
    /(?:eas(?:-cli)?|fastlane)\s+(?:build|submit|credentials)|expo\s+login|security find-identity|xcodebuild|SQC_(?:ANDROID|IOS)_/i,
  );
});

test("pull-request release gate compiles and verifies the unsigned iOS Release runtime on macOS", () => {
  const source = readRepoFile(".github/workflows/mobile-release-gate.yml");
  const packageJson = JSON.parse(readRepoFile("package.json"));

  assert.match(source, /ios-release-runtime-gate:[\s\S]*runs-on: macos-26/);
  assert.match(source, /xcodebuild[\s\S]*-configuration Release[\s\S]*CODE_SIGNING_ALLOWED=NO[\s\S]*build/);
  assert.match(source, /pnpm ios:release:verify-hermes/);
  assert.equal(packageJson.scripts["ios:release:verify-hermes"], "node scripts/check-ios-release-hermes.mjs");
});

test("iOS release packet records executable metadata and TestFlight review fields", () => {
  const packet = readRepoFile("docs/IOS_APP_STORE_RELEASE_PACKET_2026-08-21.md");

  assert.match(packet, /\| App Store version \| `0\.1\.349`/);
  assert.match(packet, /\| Secondary category \| None/);
  assert.match(packet, /Messaging and Chat: Yes — public posting/);
  assert.doesNotMatch(packet, /Messaging and Chat: Yes if/);
  assert.match(packet, /fictional, non-personal account data/);
  assert.match(packet, /show the app in use/);
  assert.match(packet, /4\+ metadata audience/);
  assert.match(packet, /\.jpeg`, `\.jpg`, or `\.png/);
  assert.match(packet, /Beta App Description, Feedback Email, Contact Information/);
});

test("pnpm 11 keeps the default release-age guard without obsolete SDK54 exceptions", () => {
  const source = readRepoFile("pnpm-workspace.yaml");
  assert.doesNotMatch(source, /^\s*minimumReleaseAge(?:Exclude)?:/m);
});

test("pnpm 11 explicitly ignores every dependency build script that CI does not need", () => {
  const source = readRepoFile("pnpm-workspace.yaml");
  const intentionallyIgnored = [
    "@clerk/shared",
    "browser-tabs-lock",
    "bufferutil",
    "core-js",
    "esbuild",
    "sharp",
    "unrs-resolver",
    "utf-8-validate",
  ];

  for (const packageName of intentionallyIgnored) {
    assert.ok(source.includes(`  "${packageName}": false`), `missing denied build-script package ${packageName}`);
  }
});

test("Android release signing stays fail-closed locally while allowing EAS credential injection", () => {
  const source = readRepoFile("apps/mobile/android/app/build.gradle");

  assert.match(source, /def sqcEasBuild = System\.getenv\("EAS_BUILD"\) == "true"/);
  assert.match(source, /if \(!sqcEasBuild && !sqcReleaseSigningConfigured && releaseArtifactTaskRequested\)[\s\S]*Refusing to build a debug-signed release APK/);
  assert.match(source, /buildTypes \{[\s\S]*release \{\s*signingConfig signingConfigs\.release/);
  assert.doesNotMatch(source, /release \{\s*signingConfig signingConfigs\.debug/);
});

test("EAS production builds use the SDK 58 builder and installable pnpm 11 for the next Play code", () => {
  for (const path of ["eas.json", "apps/mobile/eas.json"]) {
    const config = JSON.parse(readRepoFile(path));
    const production = config.build.production;

    assert.equal(production.android.image, "ubuntu-26.04-jdk-17-ndk-r27b-sdk-58", `${path} must pin the SDK 58 image instead of a mutable default`);
    assert.equal(production.node, "22.22.0", `${path} must satisfy pnpm 11's Node.js engine requirement`);
    assert.equal(production.pnpm, "11.11.0", `${path} must read the pnpm v9 lockfile with an installable reviewed pnpm release`);
    assert.equal(production.autoIncrement, true, `${path} must reserve the next Play version code`);
  }

  const app = JSON.parse(readRepoFile("apps/mobile/app.json")).expo;
  assert.equal(app.version, "0.1.349");
  assert.equal(app.android.versionCode, 349);
});

test("EAS archives omit the partial generated Android tree so SDK 58 prebuild runs", () => {
  const rootIgnore = readRepoFile(".easignore");
  const mobileIgnore = readRepoFile("apps/mobile/.easignore");

  assert.match(rootIgnore, /^apps\/mobile\/android\/$/m);
  assert.doesNotMatch(rootIgnore, /^!apps\/mobile\/android/m);
  assert.match(mobileIgnore, /^android\/$/m);
  assert.doesNotMatch(mobileIgnore, /^!android/m);
  for (const secretPattern of ["credentials.json", "credentials/", "*.jks", "*.keystore", "*.pem"]) {
    assert.ok(mobileIgnore.split("\n").includes(secretPattern), `apps/mobile/.easignore must exclude ${secretPattern}`);
  }
});

test("Android release blocks permissions that the product does not use", () => {
  const config = JSON.parse(readRepoFile("apps/mobile/app.json"));

  assert.deepEqual(config.expo.android.blockedPermissions, [
    "android.permission.READ_EXTERNAL_STORAGE",
    "android.permission.WRITE_EXTERNAL_STORAGE",
    "android.permission.SYSTEM_ALERT_WINDOW",
    "android.permission.USE_BIOMETRIC",
    "android.permission.USE_FINGERPRINT",
    "com.google.android.finsky.permission.BIND_GET_INSTALL_REFERRER_SERVICE",
  ]);
});
