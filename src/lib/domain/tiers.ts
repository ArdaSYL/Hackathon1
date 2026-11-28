import type { Tier } from "./types";

export interface TierInput {
  studentId: string;
  weightedScore: number;
  rawScore: number;
  /** ISO string or epoch ms; earlier submission wins ties. */
  submittedAt: string | number | null;
}

export interface TierResult extends TierInput {
  tier: Tier;
  rank: number;
}

function toMs(v: string | number | null): number {
  if (v === null) return Number.POSITIVE_INFINITY;
  return typeof v === "number" ? v : new Date(v).getTime();
}

export function rankResults<T extends TierInput>(results: readonly T[]): T[] {
  return [...results].sort(
    (a, b) =>
      b.weightedScore - a.weightedScore ||
      b.rawScore - a.rawScore ||
      toMs(a.submittedAt) - toMs(b.submittedAt) ||
      a.studentId.localeCompare(b.studentId),
  );
}

/**
 * EVL-05 — first ceil(N/3) high, last ceil(N/3) low (never overlapping high), rest mid.
 * N=1 → high; N=2 → high, low.
 */
export function assignTiers(results: readonly TierInput[]): TierResult[] {
  const sorted = rankResults(results);
  const n = sorted.length;
  const third = Math.ceil(n / 3);
  const highCount = Math.min(third, n);
  const lowCount = Math.min(third, n - highCount);
  return sorted.map((r, i) => ({
    ...r,
    rank: i + 1,
    tier: i < highCount ? "high" : i >= n - lowCount ? "low" : "mid",
  }));
}

/** Students who did not take the test join grouping as "mid" (SPEC §8.5, ADR-008). */
export const DID_NOT_TAKE_TIER: Tier = "mid";
