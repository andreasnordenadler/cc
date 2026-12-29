#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  resolveReleaseHermesBinaries,
  verifyHermesReleaseEvidence,
} from "./ios-hermes-release-lib.mjs";

const [appPathArgument, unexpectedArgument] = process.argv.slice(2);
if (!appPathArgument || unexpectedArgument) {
  console.error("Usage: node scripts/check-ios-release-hermes.mjs <Release.app>");
  process.exit(2);
}

let binaries;
try {
  binaries = resolveReleaseHermesBinaries(appPathArgument);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(2);
}

try {
  const { builtHermes, releaseHermes, configuration } = binaries;
  const evidence = verifyHermesReleaseEvidence({
    framework: path.basename(releaseHermes),
    configuration,
    releaseSha256: createHash("sha256").update(readFileSync(releaseHermes)).digest("hex"),
    builtUuidOutput: execFileSync("xcrun", ["dwarfdump", "--uuid", builtHermes], {
      encoding: "utf8",
    }),
    releaseUuidOutput: execFileSync("xcrun", ["dwarfdump", "--uuid", releaseHermes], {
      encoding: "utf8",
    }),
    builtSymbolsOutput: execFileSync("nm", ["-arch", "all", "-j", builtHermes], {
      encoding: "utf8",
      maxBuffer: 32 * 1024 * 1024,
    }),
    releaseSymbolsOutput: execFileSync("nm", ["-arch", "all", "-j", releaseHermes], {
      encoding: "utf8",
      maxBuffer: 32 * 1024 * 1024,
    }),
  });
  console.log(`Verified Release Hermes architectures: ${evidence.architectures.join(", ")}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
