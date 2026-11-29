import { describe, expect, it } from "vitest";
import { countByDifficulty, validateAssessmentComposition } from "../composition";
import type { Difficulty } from "../types";

const make = (easy: number, medium: number, hard: number) => {
  const qs: Array<{ id: string; difficulty: Difficulty }> = [];
  let i = 0;
  for (const [d, n] of [
    ["easy", easy],
    ["medium", medium],
    ["hard", hard],
  ] as const) {
    for (let k = 0; k < n; k++) qs.push({ id: `q${i++}`, difficulty: d });
  }
  return qs;
};

describe("validateAssessmentComposition (QB-05, ADR-019)", () => {
  it("accepts any length and any difficulty mix", () => {
    expect(validateAssessmentComposition(make(1, 0, 0))).toEqual({ ok: true });
    expect(validateAssessmentComposition(make(0, 0, 7))).toEqual({ ok: true });
    expect(validateAssessmentComposition(make(10, 10, 10))).toEqual({ ok: true });
    expect(validateAssessmentComposition(make(25, 3, 12))).toEqual({ ok: true });
  });
  it("needs at least one question", () => {
    const r = validateAssessmentComposition([]);
    expect(r.ok).toBe(false);
  });
  it("rejects a question selected twice", () => {
    const qs = make(3, 3, 3);
    qs[1] = { ...qs[1], id: qs[0].id };
    expect(validateAssessmentComposition(qs).ok).toBe(false);
  });
});

describe("countByDifficulty", () => {
  it("counts per difficulty", () => {
    expect(countByDifficulty(make(2, 0, 5))).toEqual({ easy: 2, medium: 0, hard: 5 });
  });
});
