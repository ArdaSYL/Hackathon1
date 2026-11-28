import { describe, expect, it } from "vitest";
import {
  autoSelectPlacement,
  validateAssessmentComposition,
  validatePlacementComposition,
} from "../composition";
import type { Difficulty } from "../types";

const make = (easy: number, medium: number, hard: number) => {
  const qs: Array<{ id: string; difficulty: Difficulty }> = [];
  let i = 0;
  for (const [d, n] of [
    ["easy", easy],
    ["medium", medium],
    ["hard", hard],
  ] as const)
    for (let k = 0; k < n; k++) qs.push({ id: `q${i++}`, difficulty: d });
  return qs;
};

describe("validatePlacementComposition (QB-05)", () => {
  it("accepts exactly 10/10/10", () => {
    expect(validatePlacementComposition(make(10, 10, 10))).toEqual({ ok: true });
  });
  it("reports missing and extra per difficulty in Turkish", () => {
    const r = validatePlacementComposition(make(8, 10, 12));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors).toEqual(["Kolay: 8/10 (2 eksik)", "Zor: 12/10 (2 fazla)"]);
  });
  it("rejects empty", () => {
    const r = validatePlacementComposition([]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors).toHaveLength(3);
  });
  it("rejects duplicate question ids", () => {
    const qs = make(10, 10, 10);
    qs[1] = { ...qs[1], id: qs[0].id };
    expect(validatePlacementComposition(qs).ok).toBe(false);
  });
});

describe("validateAssessmentComposition", () => {
  it("post tests only need one question", () => {
    expect(validateAssessmentComposition("post", make(1, 0, 0))).toEqual({ ok: true });
    expect(validateAssessmentComposition("post", []).ok).toBe(false);
  });
  it("placement uses the 10/10/10 rule", () => {
    expect(validateAssessmentComposition("placement", make(1, 0, 0)).ok).toBe(false);
  });
});

describe("autoSelectPlacement", () => {
  it("picks 10 of each difficulty", () => {
    const picked = autoSelectPlacement(make(12, 11, 15));
    expect(validatePlacementComposition(picked)).toEqual({ ok: true });
  });
});
