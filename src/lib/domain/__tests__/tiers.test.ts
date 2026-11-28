import { describe, expect, it } from "vitest";
import { assignTiers } from "../tiers";

const r = (id: string, w: number, raw = w, at = 0) => ({
  studentId: id,
  weightedScore: w,
  rawScore: raw,
  submittedAt: at,
});

describe("assignTiers (EVL-05)", () => {
  it("N=1 → high; N=2 → high, low", () => {
    expect(assignTiers([r("a", 10)]).map((x) => x.tier)).toEqual(["high"]);
    expect(assignTiers([r("a", 10), r("b", 5)]).map((x) => x.tier)).toEqual(["high", "low"]);
  });
  it("N=3 → high, mid, low", () => {
    expect(
      assignTiers([r("a", 1), r("b", 3), r("c", 2)]).map((x) => [x.studentId, x.tier]),
    ).toEqual([
      ["b", "high"],
      ["c", "mid"],
      ["a", "low"],
    ]);
  });
  it("N=12 → 4 high, 4 mid, 4 low; N=10 → 4/2/4", () => {
    const tally = (n: number) => {
      const res = assignTiers(Array.from({ length: n }, (_, i) => r(`s${i}`, i)));
      return ["high", "mid", "low"].map((t) => res.filter((x) => x.tier === t).length);
    };
    expect(tally(12)).toEqual([4, 4, 4]);
    expect(tally(10)).toEqual([4, 2, 4]);
    expect(tally(4)).toEqual([2, 0, 2]);
  });
  it("tie-breaks by rawScore then earlier submission", () => {
    const res = assignTiers([
      r("late", 20, 10, 200),
      r("early", 20, 10, 100),
      r("moreRaw", 20, 12, 300),
    ]);
    expect(res.map((x) => x.studentId)).toEqual(["moreRaw", "early", "late"]);
    expect(res.map((x) => x.rank)).toEqual([1, 2, 3]);
  });
});
