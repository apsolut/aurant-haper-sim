import { createHash, timingSafeEqual } from "node:crypto";

/** Compare a request header to an env secret without leaking either value. */
export function secretHeaderMatches(provided: string | null | undefined, expected: string | undefined): boolean {
  if (!expected || !provided) return false;
  const a = createHash("sha256").update(provided).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}
