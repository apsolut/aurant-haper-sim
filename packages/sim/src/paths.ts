import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

function exists(p: string) {
  try {
    return fs.existsSync(p);
  } catch {
    return false;
  }
}

export function findRepoRoot(): string {
  if (process.env.AURANT_ROOT && exists(path.join(process.env.AURANT_ROOT, "seed", "company.json"))) {
    return process.env.AURANT_ROOT;
  }
  const starts = [
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../.."),
    process.cwd(),
    path.resolve(process.cwd(), "../.."),
    path.resolve(process.cwd(), ".."),
    "/workspace/aurant-haper",
  ];
  for (const start of starts) {
    let cur = start;
    for (let i = 0; i < 8; i++) {
      if (exists(path.join(cur, "seed", "company.json"))) return cur;
      const parent = path.dirname(cur);
      if (parent === cur) break;
      cur = parent;
    }
  }
  throw new Error("Could not find seed/company.json — set AURANT_ROOT");
}

export function seedDir(): string {
  return process.env.SEED_DIR || path.join(findRepoRoot(), "seed");
}

export function dataDir(): string {
  return process.env.AURANT_DATA_DIR || path.join(findRepoRoot(), ".data");
}
