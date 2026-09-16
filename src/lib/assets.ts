import { existsSync } from "node:fs";
import path from "node:path";

export function localImage(preferred: string, fallback = ""): string {
  const file = path.join(process.cwd(), "public", preferred.replace(/^\//, ""));
  if (existsSync(file)) {
    return preferred;
  }
  return fallback;
}

export function hasLocalImage(src: string): boolean {
  return existsSync(path.join(process.cwd(), "public", src.replace(/^\//, "")));
}
