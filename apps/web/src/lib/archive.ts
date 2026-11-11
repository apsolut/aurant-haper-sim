/**
 * Archive mode: one build-time flag (NEXT_PUBLIC_ARCHIVE=1) turns the app into
 * a static, server-less archive. Every GET that used to hit /api/* is served
 * from frozen JSON under /archive/api/, and every action that needed the LLM
 * or a backend is replayed from a recording or disabled.
 */
export const ARCHIVE = process.env.NEXT_PUBLIC_ARCHIVE === "1";

export const ARCHIVE_DISABLED_LABEL = "Archived demo: live AI disabled";
export const ARCHIVE_BANNER =
  "Archived demo (Nov 2026). Live AI features are disabled; recordings show how they worked.";

/** Map a live GET endpoint to its frozen JSON when archived. */
export function apiPath(path: string): string {
  if (!ARCHIVE) return path;
  const clean = path.replace(/^\/api\//, "").replace(/\?.*$/, "").replace(/\//g, "_");
  return `/archive/api/${clean}.json`;
}
