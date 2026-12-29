import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { type TestContext } from "node:test";
import {
  parseArchitectureUuids,
  resolveReleaseHermesBinaries,
  verifyHermesReleaseEvidence,
} from "../scripts/ios-hermes-release-lib.mjs";

const releaseUuidOutput = [
  "UUID: 47523131-0F5F-395A-9F76-71E54B94A600 (x86_64) hermes",
  "UUID: E968DCE3-413B-39D3-B1AB-335C6F7FBBAB (arm64) hermes",
].join("\n");

const debugUuidOutput = [
  "UUID: B63B02AF-1729-3B64-B61A-C629DF99AD4B (x86_64) hermes",
  "UUID: 944BD49B-AD2E-3E3C-96AC-0603909FDD97 (arm64) hermes",
].join("\n");

const releaseSymbolsOutput = "000000000001 t _unrelatedReleaseSymbol";

test("uses React Native's mandatory new architecture without obsolete Expo opt-ins", () => {
  const appConfig = JSON.parse(readFileSync(new URL("../apps/mobile/app.json", import.meta.url), "utf8"));
  const requireMobile = createRequire(new URL("../apps/mobile/package.json", import.meta.url));
  const version = requireMobile("react-native/package.json").version;
  const [major, minor] = version.split(".").map(Number);
  assert.ok(major > 0 || (major === 0 && minor >= 82), "React Native 0.82+ requires the new architecture");
  assert.equal(Object.hasOwn(appConfig.expo, "newArchEnabled"), false);
  assert.equal(Object.hasOwn(appConfig.expo.ios, "newArchEnabled"), false);
});

function productsFixture(t: TestContext, platform = "iphonesimulator") {
  const root = mkdtempSync(path.join(tmpdir(), "sqc-hermes-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const products = path.join(root, `Release-${platform}`);
  const app = path.join(products, "SideQuestChess.app");
  const built = path.join(app, "Frameworks");
  const release = path.join(products, "XCFrameworkIntermediates/hermes-engine/Pre-built");
  mkdirSync(built, { recursive: true });
  mkdirSync(release, { recursive: true });
  return { app, built, release };
}

function framework(directory: string, name: string) {
  const binary = path.join(directory, `${name}.framework`, name);
  mkdirSync(path.dirname(binary));
  writeFileSync(binary, "");
  return binary;
}

for (const name of ["hermes", "hermesvm"]) {
  test(`matches ${name} to the same Release intermediate for devices and simulators`, (t) => {
    for (const platform of ["iphoneos", "iphonesimulator"]) {
      const { app, built, release } = productsFixture(t, platform);
      const builtHermes = framework(built, name);
      const releaseHermes = framework(release, name);
      assert.deepEqual(resolveReleaseHermesBinaries(app), { builtHermes, releaseHermes, configuration: `Release-${platform}` });
    }
  });
}

test("rejects ambiguous app or Release intermediate frameworks even if a matching pair exists", (t) => {
  for (const side of ["built", "release"] as const) {
    const products = productsFixture(t);
    framework(products.built, "hermesvm");
    framework(products.release, "hermesvm");
    framework(products[side], "hermes");
    assert.throws(() => resolveReleaseHermesBinaries(products.app), /exactly one supported/);
  }
});

test("rejects missing, incomplete, or mismatched Release frameworks", (t) => {
  const { app, built, release } = productsFixture(t);
  framework(built, "hermesvm");
  assert.throws(() => resolveReleaseHermesBinaries(app), /exactly one supported/);
  mkdirSync(path.join(release, "hermes.framework"));
  assert.throws(() => resolveReleaseHermesBinaries(app), /invalid Hermes binary/);
  writeFileSync(path.join(release, "hermes.framework/hermes"), "");
  assert.throws(() => resolveReleaseHermesBinaries(app), /framework mismatch/);
});

test("requires the app to be inside Release build products", () => {
  assert.throws(
    () => resolveReleaseHermesBinaries("/tmp/Debug-iphonesimulator/SideQuestChess.app"),
    /Release build products/,
  );
});

test("rejects duplicate or malformed architecture UUIDs", () => {
  assert.throws(() => parseArchitectureUuids(`${releaseUuidOutput}\n${debugUuidOutput}`), /Duplicate/);
  assert.throws(() => parseArchitectureUuids(`${releaseUuidOutput}\nUUID: ABC123 (arm64) hermesvm`), /Malformed/);
  assert.throws(() => parseArchitectureUuids(""), /No architecture UUIDs/);
});

const vmUuids = [
  "UUID: 3707BB4F-1040-3E57-8A27-2D8C9C246CF7 (x86_64) hermesvm",
  "UUID: 2B7C1531-87E8-3029-829B-B44045F5F26F (arm64) hermesvm",
].join("\n");
const vmSymbols = "__ZN8facebook6hermes12_GLOBAL__N_117HermesRuntimeImpl15debugJavaScript";
const vmEvidence = {
  framework: "hermesvm",
  configuration: "Release-iphonesimulator",
  releaseSha256: "d054a8ba71425d65fef0a4ed27380174a66adc8019862378cb066a7e1bb0bc70",
  builtUuidOutput: vmUuids,
  releaseUuidOutput: vmUuids,
  builtSymbolsOutput: `app/hermesvm (for architecture arm64):\n${vmSymbols}`,
  releaseSymbolsOutput: `ref/hermesvm (for architecture arm64):\n${vmSymbols}`,
};

test("allows the shared debugJavaScript API only for a reviewed Hermes VM Release reference", () => {
  assert.deepEqual(verifyHermesReleaseEvidence(vmEvidence).architectures, ["arm64", "x86_64"]);
  const device = "UUID: 4FFF22FD-64C1-3133-AF6A-FB74C1DFFF6F (arm64) hermesvm";
  assert.deepEqual(verifyHermesReleaseEvidence({
    ...vmEvidence,
    configuration: "Release-iphoneos",
    releaseSha256: "5c91a78e33e5303f195c6879599cd1999bdf17092e8cef7d7f7eab4ebfe20bdd",
    builtUuidOutput: device,
    releaseUuidOutput: device,
  }).architectures, ["arm64"]);
  for (const invalid of [{ configuration: "Release-iphoneos" }, { releaseSha256: "0".repeat(64) }]) {
    assert.throws(() => verifyHermesReleaseEvidence({ ...vmEvidence, ...invalid }), /Unrecognized/);
  }
});

test("rejects Hermes VM Debug symbols, unknown symbols, UUID mismatches and missing slices", () => {
  for (const key of ["builtSymbolsOutput", "releaseSymbolsOutput"]) {
    for (const symbol of ["__ZN6hermes2vm8Debugger16deleteBreakpointEy", "__ZN8facebook6hermes3cdp8CDPAgentD1Ev"]) {
      assert.throws(() => verifyHermesReleaseEvidence({ ...vmEvidence, [key]: symbol }), /Debug-only debugger or CDP/);
    }
    assert.throws(() => verifyHermesReleaseEvidence({ ...vmEvidence, [key]: "" }), /symbols do not match/);
  }
  assert.throws(() => verifyHermesReleaseEvidence({ ...vmEvidence, builtSymbolsOutput: "unexpected" }), /symbols do not match/);
  assert.throws(() => verifyHermesReleaseEvidence({ ...vmEvidence, builtUuidOutput: debugUuidOutput }), /UUID mismatch/);
  assert.throws(() => verifyHermesReleaseEvidence({ ...vmEvidence, builtUuidOutput: vmUuids.split("\n")[1] }), /architecture set mismatch/);
});

test("accepts a built Hermes framework matching the installed release framework", () => {
  assert.doesNotThrow(() =>
    verifyHermesReleaseEvidence({
      builtUuidOutput: releaseUuidOutput,
      releaseUuidOutput,
      builtSymbolsOutput: releaseSymbolsOutput,
      releaseSymbolsOutput,
    }),
  );
});

test("rejects a Debug Hermes framework copied into a Release app", () => {
  assert.throws(
    () =>
      verifyHermesReleaseEvidence({
        builtUuidOutput: debugUuidOutput,
        releaseUuidOutput,
        builtSymbolsOutput:
          "000000000000e480 t HermesRuntimeImpl15debugJavaScript\n000000000000ed0c t debugJavaScript",
        releaseSymbolsOutput,
      }),
    /Debug Hermes symbol debugJavaScript/,
  );
});

test("rejects a Hermes framework whose architecture UUIDs do not match the release framework", () => {
  assert.throws(
    () =>
      verifyHermesReleaseEvidence({
        builtUuidOutput: debugUuidOutput,
        releaseUuidOutput,
        builtSymbolsOutput: "",
        releaseSymbolsOutput,
      }),
    /UUID mismatch.*arm64.*x86_64/,
  );
});

test("rejects a built Hermes framework missing an architecture from the release reference", () => {
  assert.throws(
    () =>
      verifyHermesReleaseEvidence({
        builtUuidOutput: releaseUuidOutput.split("\n")[1],
        releaseUuidOutput,
        builtSymbolsOutput: "",
        releaseSymbolsOutput,
      }),
    /architecture set mismatch.*x86_64/,
  );
});

test("rejects a Debug Hermes binary masquerading as the Release reference", () => {
  assert.throws(
    () =>
      verifyHermesReleaseEvidence({
        builtUuidOutput: debugUuidOutput,
        releaseUuidOutput: debugUuidOutput,
        builtSymbolsOutput: "",
        releaseSymbolsOutput: "000000000000e480 t HermesRuntimeImpl15debugJavaScript",
      }),
    /Release reference contains the Debug Hermes symbol/,
  );
});
