/**
 * EXM-03 — remaining time on the server clock. Returns null while the end time is unknown,
 * so callers never mistake "not loaded yet" for "time is up" (auto-submit guard).
 */
export function remainingMs(
  endsAt: string | null | undefined,
  clientNow: number,
  offsetMs: number,
): number | null {
  if (!endsAt) return null;
  const end = new Date(endsAt).getTime();
  if (Number.isNaN(end)) return null;
  return Math.max(0, end - (clientNow + offsetMs));
}
