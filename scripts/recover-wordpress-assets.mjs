#!/usr/bin/env node

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import process from "node:process";
import { spawnSync } from "node:child_process";

const [manifestArg, outputArg, ...archiveArgs] = process.argv.slice(2);

if (!manifestArg || !outputArg || archiveArgs.length === 0) {
  process.stderr.write(
    "Usage: node scripts/recover-wordpress-assets.mjs <manifest.json> <output-dir> <uploads.zip> [uploads2.zip]\n",
  );
  process.exit(2);
}

const manifestPath = resolve(manifestArg);
const outputRoot = resolve(outputArg);
const archives = archiveArgs.map((archive) => resolve(archive));
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const requestedPaths = manifest.referencedOriginals;

if (!Array.isArray(requestedPaths)) {
  throw new Error("The manifest does not expose referencedOriginals[].");
}

const safeRelativePath = (value) => {
  if (
    typeof value !== "string" ||
    value.startsWith("/") ||
    value.split("/").includes("..")
  ) {
    throw new Error(`Unsafe WordPress asset path: ${String(value)}`);
  }
  return value;
};

const wildcardFor = (entry) => {
  const wildcard = [...entry]
    .map((character) => (character.codePointAt(0) > 0x7f ? "*" : character))
    .join("")
    .replace(/\*+/g, "*");
  return wildcard;
};

const runUnzip = (archive, entry) =>
  spawnSync("unzip", ["-p", archive, entry], {
    encoding: null,
    maxBuffer: 1024 * 1024 * 1024,
  });

const extract = (relativePath) => {
  const exactEntry = `uploads/${relativePath}`;

  for (const archive of archives) {
    const exact = runUnzip(archive, exactEntry);
    if (exact.status === 0 && exact.stdout.length > 0) {
      return { bytes: exact.stdout, archive, entry: exactEntry, strategy: "exact" };
    }
  }

  if ([...exactEntry].some((character) => character.codePointAt(0) > 0x7f)) {
    const wildcardEntry = wildcardFor(exactEntry);
    for (const archive of archives) {
      const fallback = runUnzip(archive, wildcardEntry);
      if (fallback.status === 0 && fallback.stdout.length > 0) {
        return {
          bytes: fallback.stdout,
          archive,
          entry: wildcardEntry,
          strategy: "unicode-wildcard",
        };
      }
    }
  }

  return null;
};

mkdirSync(outputRoot, { recursive: true, mode: 0o755 });

const recovered = [];
const missing = [];

for (const rawPath of requestedPaths) {
  const relativePath = safeRelativePath(rawPath);
  const result = extract(relativePath);

  if (!result) {
    missing.push(relativePath);
    continue;
  }

  const destination = resolve(outputRoot, relativePath);
  if (!destination.startsWith(`${outputRoot}/`)) {
    throw new Error(`Extraction escaped output directory: ${relativePath}`);
  }

  mkdirSync(dirname(destination), { recursive: true, mode: 0o755 });
  writeFileSync(destination, result.bytes, { mode: 0o644 });
  recovered.push({
    path: relativePath,
    bytes: result.bytes.length,
    sha256: createHash("sha256").update(result.bytes).digest("hex"),
    archive: basename(result.archive),
    archiveEntry: result.entry,
    strategy: result.strategy,
  });
}

const report = {
  generatedAt: new Date().toISOString(),
  sourceManifest: basename(manifestPath),
  requestedCount: requestedPaths.length,
  recoveredCount: recovered.length,
  missingCount: missing.length,
  missing,
  recovered,
};

writeFileSync(
  resolve(outputRoot, "recovery-manifest.json"),
  `${JSON.stringify(report, null, 2)}\n`,
  { mode: 0o644 },
);

process.stdout.write(
  `${JSON.stringify(
    {
      requested: report.requestedCount,
      recovered: report.recoveredCount,
      missing: report.missing,
      outputRoot,
    },
    null,
    2,
  )}\n`,
);

if (missing.length > 0) {
  process.exitCode = 1;
}
