import { describe, expect, it } from "vitest";
import {
  computeTotalScore,
  isEvaluable,
  partitionEvaluable,
  RUBRIC_WEIGHTS,
  toTwoScoreView,
} from "../rubric";

describe("computeTotalScore (AI-03)", () => {
  it("weights sum to 1", () => {
    expect(Object.values(RUBRIC_WEIGHTS).reduce((a, b) => a + b, 0)).toBeCloseTo(1);
  });
  it.each([
    [{ concept_accuracy: 10, coverage: 10, clarity: 10, participation: 10 }, 100],
    [{ concept_accuracy: 0, coverage: 0, clarity: 0, participation: 0 }, 0],
    [{ concept_accuracy: 8, coverage: 6, clarity: 7, participation: 9 }, 32 + 15 + 10.5 + 18],
    [{ concept_accuracy: 5, coverage: 5, clarity: 5, participation: 5 }, 50],
  ])("%j → %d", (scores, total) => {
    expect(computeTotalScore(scores)).toBe(Math.round(total));
  });
  it("clamps out-of-range input", () => {
    expect(
      computeTotalScore({ concept_accuracy: 15, coverage: -3, clarity: 10, participation: 10 }),
    ).toBe(75);
  });
  it("maps to the future two-score view", () => {
    expect(
      toTwoScoreView({ concept_accuracy: 10, coverage: 10, clarity: 10, participation: 4 }),
    ).toEqual({
      subjectMastery: 100,
      participation: 40,
    });
  });
});

describe("evaluation thresholds (AI-12 MVP)", () => {
  it("needs ≥30 s and ≥40 words", () => {
    expect(isEvaluable({ speakingSeconds: 30, wordCount: 40 })).toBe(true);
    expect(isEvaluable({ speakingSeconds: 29, wordCount: 100 })).toBe(false);
    expect(isEvaluable({ speakingSeconds: 100, wordCount: 39 })).toBe(false);
    const p = partitionEvaluable([
      { id: "a", speakingSeconds: 60, wordCount: 80 },
      { id: "b", speakingSeconds: 5, wordCount: 3 },
    ]);
    expect(p.evaluable.map((x) => x.id)).toEqual(["a"]);
    expect(p.notEvaluable.map((x) => x.id)).toEqual(["b"]);
  });
});
