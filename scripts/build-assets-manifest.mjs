#!/usr/bin/env node

import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import process from "node:process";

const projectRoot = resolve(import.meta.dirname, "..");
const scanRoots = [resolve(projectRoot, "public/documents"), resolve(projectRoot, "public/images")];
const output = resolve(projectRoot, "src/content/assets-manifest.json");

const walk = (directory) =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });

const records = scanRoots
  .flatMap(walk)
  .sort((left, right) => left.localeCompare(right, "en"))
  .map((path) => {
    const bytes = readFileSync(path);
    return {
      path: relative(projectRoot, path).split(sep).join("/"),
      bytes: statSync(path).size,
      sha256: createHash("sha256").update(bytes).digest("hex"),
    };
  });

writeFileSync(output, `${JSON.stringify(records, null, 2)}\n`);
process.stdout.write(`${JSON.stringify({ files: records.length, output }, null, 2)}\n`);
