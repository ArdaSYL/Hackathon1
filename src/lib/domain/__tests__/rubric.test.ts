import { describe, expect, it } from "vitest";
import {
  computeTotalScore,
  isMeetingEvaluable,
  MIN_MEETING_WORDS,
  RUBRIC_WEIGHTS,
} from "../rubric";

describe("computeTotalScore (AI-03)", () => {
  it("weights sum to 1", () => {
    expect(Object.values(RUBRIC_WEIGHTS).reduce((a, b) => a + b, 0)).toBeCloseTo(1);
  });
  it.each([
    [{ concept_accuracy: 10, coverage: 10, clarity: 10, collaboration: 10 }, 100],
    [{ concept_accuracy: 0, coverage: 0, clarity: 0, collaboration: 0 }, 0],
    [{ concept_accuracy: 8, coverage: 6, clarity: 7, collaboration: 9 }, 32 + 15 + 10.5 + 18],
    [{ concept_accuracy: 5, coverage: 5, clarity: 5, collaboration: 5 }, 50],
  ])("%j → %d", (scores, total) => {
    expect(computeTotalScore(scores)).toBe(Math.round(total));
  });
  it("clamps out-of-range input", () => {
    expect(
      computeTotalScore({ concept_accuracy: 15, coverage: -3, clarity: 10, collaboration: 10 }),
    ).toBe(75);
  });
});

describe("isMeetingEvaluable (AI-12)", () => {
  it("needs a minimum amount of speech", () => {
    expect(isMeetingEvaluable(MIN_MEETING_WORDS)).toBe(true);
    expect(isMeetingEvaluable(MIN_MEETING_WORDS - 1)).toBe(false);
  });
});
