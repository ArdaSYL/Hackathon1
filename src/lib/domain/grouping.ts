import { t } from "@/lib/i18n/tr";
import { createRng, shuffle } from "./random";
import { round2 } from "./scoring";
import type { Tier } from "./types";

export interface GroupingStudent {
  studentId: string;
  score: number;
  tier: Tier;
}

export interface BuiltGroup<S extends GroupingStudent = GroupingStudent> {
  name: string;
  members: S[];
  avgScore: number;
}

export interface GroupingResult<S extends GroupingStudent = GroupingStudent> {
  groups: BuiltGroup<S>[];
  balanceDelta: number;
  warnings: string[];
}

const TIER_ORDER: Tier[] = ["high", "mid", "low"];

const avg = (xs: readonly GroupingStudent[]) =>
  xs.length ? xs.reduce((s, x) => s + x.score, 0) / xs.length : 0;
const count = (xs: readonly GroupingStudent[], tier: Tier) =>
  xs.filter((x) => x.tier === tier).length;

/**
 * MTC-03/05/06 — balanced heterogeneous grouping (SPEC §8.7):
 * tier-ordered, seed-shuffled within tier, snake-draft, leftovers to the lowest-average
 * group, then a swap-based repair so every group has a high and a low member if possible.
 */
export function buildGroups<S extends GroupingStudent>(
  students: readonly S[],
  groupSize: number,
  seed: number,
): GroupingResult<S> {
  const n = students.length;
  if (n === 0) return { groups: [], balanceDelta: 0, warnings: [t.grouping.warnNoStudents] };
  const k = Math.max(2, Math.min(5, Math.floor(groupSize)));
  const g = Math.max(1, Math.floor(n / k));
  const rng = createRng(seed);

  // 1-2. Order: tiers high → mid → low; inside a tier by score desc then seeded shuffle.
  const ordered: S[] = [];
  for (const tier of TIER_ORDER) {
    const inTier = students
      .filter((s) => s.tier === tier)
      .sort((a, b) => b.score - a.score);
    ordered.push(...shuffle(inTier, rng));
  }

  // 3. Snake draft for the first g*k students.
  const buckets: S[][] = Array.from({ length: g }, () => []);
  const drafted = Math.min(n, g * k);
  for (let i = 0; i < drafted; i++) {
    const round = Math.floor(i / g);
    const pos = i % g;
    const idx = round % 2 === 0 ? pos : g - 1 - pos;
    buckets[idx].push(ordered[i]);
  }

  // 4. Leftovers (lowest scorers) go to the lowest-average group under the k+1 cap.
  for (const s of ordered.slice(drafted)) {
    const byAvg = buckets
      .map((members, idx) => ({ idx, a: avg(members), size: members.length }))
      .sort((x, y) => x.a - y.a || x.size - y.size || x.idx - y.idx);
    const target =
      byAvg.find((b) => b.size < k + 1) ??
      [...byAvg].sort((x, y) => x.size - y.size || x.a - y.a)[0];
    buckets[target.idx].push(s);
  }

  // 5. Repair: make sure every group has at least one high and one low (if possible).
  repairTier(buckets, "high");
  repairTier(buckets, "low");

  const warnings: string[] = [];
  const groups = buckets.map((members, i) => {
    const name = t.grouping.groupName(i + 1);
    if (n >= 2) {
      if (count(members, "high") === 0) warnings.push(t.grouping.warnNoHigh(name));
      if (count(members, "low") === 0) warnings.push(t.grouping.warnNoLow(name));
    }
    return { name, members, avgScore: round2(avg(members)) };
  });
  if (warnings.length && (count(students, "high") < g || count(students, "low") < g)) {
    warnings.unshift(t.grouping.warnTooFew);
  }

  const avgs = groups.map((gr) => gr.avgScore);
  const balanceDelta = round2(Math.max(...avgs) - Math.min(...avgs));
  return { groups, balanceDelta, warnings };
}

/**
 * For each group missing `tier`, take one `tier` member from a group that has 2+ and swap it
 * with a member of the receiving group that the donor can spare (prefer mid).
 */
function repairTier<S extends GroupingStudent>(buckets: S[][], tier: Tier) {
  const other: Tier = tier === "high" ? "low" : "high";
  for (let guard = 0; guard < buckets.length * 2; guard++) {
    const needy = buckets.findIndex((b) => count(b, tier) === 0);
    if (needy === -1) return;
    const donor = buckets.findIndex((b) => count(b, tier) >= 2);
    if (donor === -1) return;

    const recv = buckets[needy];
    // Receiver gives back a mid, or an `other` only if it has 2+ of them (to keep its own constraint).
    const giveIdx = (() => {
      const mid = recv.findIndex((s) => s.tier === "mid");
      if (mid !== -1) return mid;
      if (count(recv, other) >= 2) return recv.findIndex((s) => s.tier === other);
      return -1;
    })();
    if (giveIdx === -1) return;

    const takeIdx = buckets[donor].findIndex((s) => s.tier === tier);
    const taken = buckets[donor][takeIdx];
    buckets[donor][takeIdx] = recv[giveIdx];
    recv[giveIdx] = taken;
  }
}

export type BalanceLabel = "veryGood" | "good" | "bad";

/**
 * Interpretation of balanceDelta (shown to the teacher). Scores are correct-answer counts and
 * tests can be any length (ADR-019), so the thresholds are a share of the maximum score —
 * exactly the old 3 and 8 points on the 60-point scale (5% and ~13.3%).
 */
const VERY_GOOD_SHARE = 3 / 60;
const GOOD_SHARE = 8 / 60;

export function balanceLabel(balanceDelta: number, maxScore: number): BalanceLabel {
  // Tiny epsilon so ratios like 4/30 that equal 8/60 are not lost to floating point.
  const share = maxScore > 0 ? balanceDelta / maxScore - 1e-9 : 0;
  if (share <= VERY_GOOD_SHARE) return "veryGood";
  if (share <= GOOD_SHARE) return "good";
  return "bad";
}
