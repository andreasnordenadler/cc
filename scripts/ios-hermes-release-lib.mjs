import { lstatSync, readdirSync } from "node:fs";
import path from "node:path";

const UUID_LINE = /^UUID:\s+([0-9A-F]{8}(?:-[0-9A-F]{4}){3}-[0-9A-F]{12})\s+\(([\w-]+)\)/i;

// RN 0.88.2: Maven com.facebook.hermes:hermes-ios:260318099.0.5, classifier
// hermes-ios-release.tar.gz, archive SHA-256 verified against Maven Central and
// repo.reactnative.dev: 4e137490ffdf5b145bd629c5cabdfe9aee54573308d7c357bc3300ac78d64507.
// Hash the unmodified hermesvm.framework/hermesvm in each vendor XCFramework
// slice. Requalify both Debug and Release archives before updating these pins.
const HERMES_VM_SHA256 = new Map([
  ["Release-iphoneos", "5c91a78e33e5303f195c6879599cd1999bdf17092e8cef7d7f7eab4ebfe20bdd"],
  ["Release-iphonesimulator", "d054a8ba71425d65fef0a4ed27380174a66adc8019862378cb066a7e1bb0bc70"],
]);

function hermesBinary(directory) {
  const frameworks = readdirSync(directory).filter((entry) => /^hermes.*\.framework$/i.test(entry));
  if (frameworks.length !== 1 || !["hermes.framework", "hermesvm.framework"].includes(frameworks[0])) {
    throw new Error(`Expected exactly one supported Hermes framework in ${directory}, found: ${frameworks.join(", ") || "none"}.`);
  }
  const framework = path.join(directory, frameworks[0]);
  const binary = path.join(framework, path.basename(framework, ".framework"));
  if (!lstatSync(framework).isDirectory() || !lstatSync(binary, { throwIfNoEntry: false })?.isFile()) {
    throw new Error(`Missing or invalid Hermes binary: ${binary}`);
  }
  return binary;
}

export function resolveReleaseHermesBinaries(appPath) {
  const app = path.resolve(appPath);
  const releaseProducts = path.dirname(app);
  if (!app.endsWith(".app") || !/^Release-(?:iphoneos|iphonesimulator)$/.test(path.basename(releaseProducts))) {
    throw new Error("Release app must be inside Xcode's Release build products directory.");
  }
  // Resolve each side independently. A stale copy of either layout must fail the gate.
  const builtHermes = hermesBinary(path.join(app, "Frameworks"));
  const releaseHermes = hermesBinary(
    path.join(releaseProducts, "XCFrameworkIntermediates/hermes-engine/Pre-built"),
  );
  if (path.basename(builtHermes) !== path.basename(releaseHermes)) {
    throw new Error(`Hermes framework mismatch: ${builtHermes} vs ${releaseHermes}`);
  }
  return { builtHermes, releaseHermes, configuration: path.basename(releaseProducts) };
}

export function parseArchitectureUuids(output) {
  const uuids = new Map();
  for (const line of output.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const match = line.trim().match(UUID_LINE);
    if (!match) throw new Error("Malformed architecture UUID in dwarfdump output.");
    if (uuids.has(match[2])) throw new Error(`Duplicate Hermes architecture: ${match[2]}`);
    uuids.set(match[2], match[1].toUpperCase());
  }
  if (uuids.size === 0) {
    throw new Error("No architecture UUIDs found in dwarfdump output.");
  }
  return uuids;
}

function symbolNames(output) {
  // nm -arch all -j includes an architecture header for each universal slice.
  return output.split(/\r?\n/).filter((line) => line && !/ \(for architecture [\w-]+\):$/.test(line));
}

export function verifyHermesReleaseEvidence({
  builtUuidOutput,
  releaseUuidOutput,
  builtSymbolsOutput,
  releaseSymbolsOutput,
  framework = "hermes",
  configuration = "",
  releaseSha256 = "",
}) {
  if (framework === "hermesvm") {
    if (HERMES_VM_SHA256.get(configuration) !== releaseSha256) {
      throw new Error(`Unrecognized Hermes VM Release reference for ${configuration}. Verify the vendor archive.`);
    }
    // Both vendor builds expose debugJavaScript. Only Debug has the VM debugger
    // and CDP implementation. Also reject any other symbol absent from Release.
    const debuggerSymbol = /6hermes2vm8Debugger|6hermes3cdp/;
    if (debuggerSymbol.test(builtSymbolsOutput) || debuggerSymbol.test(releaseSymbolsOutput)) {
      throw new Error("Hermes VM contains Debug-only debugger or CDP symbols.");
    }
    const releaseSymbols = new Set(symbolNames(releaseSymbolsOutput));
    const builtSymbols = symbolNames(builtSymbolsOutput);
    if (!releaseSymbols.size || !builtSymbols.length || builtSymbols.some((name) => !releaseSymbols.has(name))) {
      throw new Error("Hermes VM symbols do not match the reviewed Release reference.");
    }
  } else if (framework !== "hermes") {
    throw new Error(`Unsupported Hermes framework: ${framework}`);
  } else if (/debugJavaScript/.test(builtSymbolsOutput)) {
    throw new Error(
      "Release app contains the Debug Hermes symbol debugJavaScript; rebuild from a clean Release Pods/DerivedData state.",
    );
  } else if (/debugJavaScript/.test(releaseSymbolsOutput)) {
    throw new Error(
      "Release reference contains the Debug Hermes symbol debugJavaScript; CocoaPods did not select a trusted Release framework.",
    );
  }

  const built = parseArchitectureUuids(builtUuidOutput);
  const release = parseArchitectureUuids(releaseUuidOutput);
  const missingArchitectures = [...release.keys()]
    .filter((architecture) => !built.has(architecture))
    .sort();
  const unexpectedArchitectures = [...built.keys()]
    .filter((architecture) => !release.has(architecture))
    .sort();
  if (missingArchitectures.length > 0 || unexpectedArchitectures.length > 0) {
    throw new Error(
      `Hermes architecture set mismatch; missing from built binary: ${missingArchitectures.join(", ") || "none"}; unexpected: ${unexpectedArchitectures.join(", ") || "none"}.`,
    );
  }

  const mismatchedArchitectures = [...built]
    .filter(([architecture, uuid]) => release.get(architecture) !== uuid)
    .map(([architecture]) => architecture)
    .sort();

  if (mismatchedArchitectures.length > 0) {
    throw new Error(
      `Hermes Release UUID mismatch for architectures: ${mismatchedArchitectures.join(", ")}.`,
    );
  }

  return {
    architectures: [...built.keys()].sort(),
  };
}
