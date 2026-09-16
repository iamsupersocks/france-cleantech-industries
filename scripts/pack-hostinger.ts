import { spawn } from "node:child_process";
import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const bundleRoot = path.resolve("dist-hostinger");
const siteRoot = path.join(bundleRoot, "site");
const maintenanceRoot = path.resolve("maintenance-site");
const distRoot = path.resolve("dist");

const excludedNames = new Set([
  "qa",
  "screenshots",
  ".htpasswd",
  ".env",
  ".git",
  "node_modules",
]);

const secretPattern =
  /(sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|xox[baprs]-[A-Za-z0-9-]{20,}|AKIA[0-9A-Z]{16}|BEGIN (RSA |OPENSSH |PGP )?PRIVATE KEY|\$2[aby]\$|\.htpasswd)/i;

const attrPattern = /(?:href|src)=["']([^"']+)["']/gi;
const cssUrlPattern = /url\((['"]?)([^'")]+)\1\)/gi;

function run(command: string, args: string[], env: NodeJS.ProcessEnv): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: root,
      env: { ...process.env, ...env },
      stdio: "inherit",
    });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(`${command} ${args.join(" ")} exited ${code}`));
    });
  });
}

async function walk(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const resolved = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        return walk(resolved);
      }
      return [resolved];
    }),
  );
  return files.flat();
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function isSkippableRef(value: string): boolean {
  return (
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("mailto:") ||
    value.startsWith("#") ||
    value.startsWith("data:") ||
    value.startsWith("javascript:")
  );
}

function collectLocalRefs(text: string): string[] {
  const refs: string[] = [];
  for (const match of text.matchAll(attrPattern)) {
    if (match[1]) {
      refs.push(match[1]);
    }
  }
  for (const match of text.matchAll(cssUrlPattern)) {
    if (match[2]) {
      refs.push(match[2]);
    }
  }
  return refs;
}

await rm(bundleRoot, { recursive: true, force: true });
await run("npm", ["run", "build"], { BASE_PATH: "/site/" });
await run("npm", ["run", "check:site"], { BASE_PATH: "/site/" });

await mkdir(bundleRoot, { recursive: true });
await cp(distRoot, siteRoot, { recursive: true });
await writeFile(
  path.join(siteRoot, "robots.txt"),
  [
    "User-agent: *",
    "Allow: /",
    "",
    "Sitemap: https://france-cleantech-industries.com/site/sitemap-index.xml",
    "",
  ].join("\n"),
);

const maintenanceHtml = await readFile(
  path.join(maintenanceRoot, "index.html"),
  "utf8",
);
await writeFile(path.join(bundleRoot, "index.html"), maintenanceHtml);

const sourceAssets = path.join(maintenanceRoot, "assets");
const destAssets = path.join(bundleRoot, "assets");
await mkdir(destAssets, { recursive: true });
for (const entry of await readdir(sourceAssets, { withFileTypes: true })) {
  if (!entry.isFile() || entry.name.startsWith(".")) {
    continue;
  }
  await cp(path.join(sourceAssets, entry.name), path.join(destAssets, entry.name));
}

const bundleFiles = await walk(bundleRoot);
for (const file of bundleFiles) {
  const rel = path.relative(bundleRoot, file);
  const parts = rel.split(path.sep);
  if (parts.some((part) => excludedNames.has(part) || part.endsWith(".htpasswd"))) {
    fail(`excluded path in bundle: ${rel}`);
  }
}

for (const required of [
  "index.html",
  "assets/ico-fci.png",
  "assets/logo-fci.png",
  "site/index.html",
  "site/robots.txt",
]) {
  try {
    await stat(path.join(bundleRoot, required));
  } catch {
    fail(`missing ${required}`);
  }
}

if (!/name="robots"\s+content="noindex\s*,\s*nofollow"/i.test(maintenanceHtml)) {
  fail("maintenance page missing robots noindex,nofollow");
}
if (/https?:\/\//i.test(maintenanceHtml)) {
  fail("maintenance page has a remote URL");
}
if (secretPattern.test(maintenanceHtml)) {
  fail("maintenance page looks like it contains a secret");
}

const prefixErrors: string[] = [];
const secretHits: string[] = [];

for (const file of await walk(siteRoot)) {
  const rel = path.relative(bundleRoot, file);
  if (secretPattern.test(path.basename(file))) {
    secretHits.push(rel);
  }
  if (!/\.(html|css|js|xml|txt|json)$/i.test(file)) {
    continue;
  }
  const text = await readFile(file, "utf8");
  if (secretPattern.test(text)) {
    secretHits.push(rel);
  }
  if (!/\.(html|css|js)$/i.test(file)) {
    continue;
  }
  for (const raw of collectLocalRefs(text)) {
    if (isSkippableRef(raw)) {
      continue;
    }
    const clean = raw.split("#")[0]?.split("?")[0] ?? "";
    if (!clean || !clean.startsWith("/")) {
      continue;
    }
    if (clean !== "/site" && !clean.startsWith("/site/")) {
      prefixErrors.push(`${path.relative(siteRoot, file)} -> ${raw}`);
    }
  }
}

if (secretHits.length || prefixErrors.length) {
  console.error(
    JSON.stringify({ secretHits, prefixErrors: prefixErrors.slice(0, 40) }, null, 2),
  );
  process.exit(1);
}

process.stdout.write(
  `pack-hostinger ok root=maintenance site=/site/ files=${bundleFiles.length}\n`,
);
