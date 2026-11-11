import fs from "node:fs";
import path from "node:path";
import { ARCHIVE } from "@/lib/archive";

type Frozen = {
  tickets?: { id: string }[];
  customers?: { id: string }[];
  employees?: { id: string }[];
  appointments?: { id: string }[];
};

let cache: Frozen | null = null;
function frozen(): Frozen {
  if (cache) return cache;
  const file = path.join(process.cwd(), "public", "archive", "api", "state.json");
  cache = fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, "utf8")) as Frozen) : {};
  return cache;
}

/** Static params for archive builds; empty (fully dynamic) otherwise. */
export function archiveParams<K extends string>(key: K, list: keyof Frozen): Record<K, string>[] {
  if (!ARCHIVE) return [];
  return (frozen()[list] || []).map((row) => ({ [key]: row.id }) as Record<K, string>);
}
