import { describe, expect, it } from "vitest";
import { balanceLabel, buildGroups, type GroupingStudent } from "../grouping";
import { createRng, shuffle } from "../random";
import { assignTiers } from "../tiers";

function cohort(n: number, seed = 1): GroupingStudent[] {
  const rng = createRng(seed);
  const raw = Array.from({ length: n }, (_, i) => ({
    studentId: `s${i}`,
    score: Math.round(rng() * 30),
    submittedAt: i,
  }));
  return assignTiers(raw).map((r) => ({
    studentId: r.studentId,
    score: r.score,
    tier: r.tier,
  }));
}

const sizes = (r: ReturnType<typeof buildGroups>) => r.groups.map((g) => g.members.length);
const hasTiers = (r: ReturnType<typeof buildGroups>) =>
  r.groups.every(
    (g) => g.members.some((m) => m.tier === "high") && g.members.some((m) => m.tier === "low"),
  );

describe("buildGroups (MTC-03/05/06)", () => {
  it("27 students, k=4 → 6 groups, nobody alone, all placed once", () => {
    const students = cohort(27);
    const r = buildGroups(students, 4, 42);
    expect(r.groups).toHaveLength(6);
    expect(sizes(r).every((s) => s >= 4 && s <= 5)).toBe(true);
    const ids = r.groups.flatMap((g) => g.members.map((m) => m.studentId));
    expect(ids).toHaveLength(27);
    expect(new Set(ids).size).toBe(27);
  });

  it("5 students, k=4 → 1 group of 5", () => {
    const r = buildGroups(cohort(5), 4, 1);
    expect(sizes(r)).toEqual([5]);
  });

  it("every group has a high and a low member when possible", () => {
    for (const [n, k] of [
      [12, 3],
      [24, 4],
      [27, 4],
      [30, 5],
      [18, 3],
      [12, 4],
    ] as const) {
      for (let seed = 1; seed <= 20; seed++) {
        const r = buildGroups(cohort(n, seed), k, seed);
        expect(hasTiers(r), `n=${n} k=${k} seed=${seed}`).toBe(true);
        expect(r.warnings).toEqual([]);
      }
    }
  });

  it("is deterministic for the same seed and varies with the seed", () => {
    const students = cohort(24);
    const a = buildGroups(students, 4, 7);
    const b = buildGroups(students, 4, 7);
    expect(a).toEqual(b);
    const signatures = new Set(
      [1, 2, 3, 4, 5].map((seed) =>
        JSON.stringify(
          buildGroups(students, 4, seed).groups.map((g) =>
            g.members.map((m) => m.studentId).sort(),
          ),
        ),
      ),
    );
    expect(signatures.size).toBeGreaterThan(1);
  });

  it("is more balanced than a random split", () => {
    const students = cohort(24, 3);
    let snake = 0;
    let random = 0;
    for (let seed = 1; seed <= 30; seed++) {
      snake += buildGroups(students, 4, seed).balanceDelta;
      const shuffled = shuffle(students, createRng(seed * 13));
      const avgs = Array.from({ length: 6 }, (_, g) => {
        const m = shuffled.slice(g * 4, g * 4 + 4);
        return m.reduce((s, x) => s + x.score, 0) / m.length;
      });
      random += Math.max(...avgs) - Math.min(...avgs);
    }
    expect(snake).toBeLessThan(random);
  });

  it("warns when the tier constraint is impossible (13 students, k=2 → 6 groups, 5 highs)", () => {
    const r = buildGroups(cohort(13), 2, 1);
    expect(r.groups).toHaveLength(6);
    expect(r.warnings[0]).toMatch(/Öğrenci sayısı az/);
  });

  it("works with very few students", () => {
    const r = buildGroups(cohort(2), 2, 1);
    expect(r.groups).toHaveLength(1);
    expect(hasTiers(r)).toBe(true);
    const tiny = buildGroups([{ studentId: "a", score: 10, tier: "high" }], 2, 1);
    expect(tiny.groups[0].members).toHaveLength(1);
  });

  it("handles a class where everybody is mid (did-not-take)", () => {
    const students = Array.from({ length: 8 }, (_, i) => ({
      studentId: `m${i}`,
      score: 0,
      tier: "mid" as const,
    }));
    const r = buildGroups(students, 4, 1);
    expect(sizes(r)).toEqual([4, 4]);
    expect(r.warnings.length).toBeGreaterThan(0);
  });

  it("empty input", () => {
    expect(buildGroups([], 4, 1).groups).toEqual([]);
  });

  it("labels balance relative to the test length", () => {
    // 30-question test: ≤1.5 very good, ≤4 good (same shares as 3 and 8 of 60)
    expect(balanceLabel(1, 30)).toBe("veryGood");
    expect(balanceLabel(1.5, 30)).toBe("veryGood");
    expect(balanceLabel(3, 30)).toBe("good");
    expect(balanceLabel(4, 30)).toBe("good");
    expect(balanceLabel(4.1, 30)).toBe("bad");
    expect(balanceLabel(8, 60)).toBe("good");
    expect(balanceLabel(6, 30)).toBe("bad");
    // the same 3-point gap is "bad" on a 10-question test but "very good" on 60
    expect(balanceLabel(3, 10)).toBe("bad");
    expect(balanceLabel(3, 60)).toBe("veryGood");
    expect(balanceLabel(0, 0)).toBe("veryGood");
  });
});
