import { describe, expect, it } from "vitest";
import { SCORING_WEIGHTS, scoreAttempt } from "../scoring";
import type { QuestionForScoring } from "../types";

const questions: QuestionForScoring[] = [
  ...Array.from({ length: 10 }, (_, i) => ({
    id: `e${i}`,
    difficulty: "easy" as const,
    correctIndex: 0,
  })),
  ...Array.from({ length: 10 }, (_, i) => ({
    id: `m${i}`,
    difficulty: "medium" as const,
    correctIndex: 1,
  })),
  ...Array.from({ length: 10 }, (_, i) => ({
    id: `h${i}`,
    difficulty: "hard" as const,
    correctIndex: 2,
  })),
];

describe("scoreAttempt (EVL-01/03)", () => {
  it("weights are 1/2/3 with max 60", () => {
    expect(SCORING_WEIGHTS).toEqual({ easy: 1, medium: 2, hard: 3 });
    const all = questions.map((q) => ({ questionId: q.id, selectedIndex: q.correctIndex }));
    const r = scoreAttempt(questions, all);
    expect(r).toMatchObject({
      rawScore: 30,
      weightedScore: 60,
      maxWeighted: 60,
      scorePercent: 100,
    });
  });

  it("counts correct / wrong / blank per difficulty; no penalty", () => {
    const answers = [
      { questionId: "e0", selectedIndex: 0 },
      { questionId: "e1", selectedIndex: 3 },
      { questionId: "m0", selectedIndex: 1 },
      { questionId: "h0", selectedIndex: 2 },
      { questionId: "h1", selectedIndex: null },
    ];
    const r = scoreAttempt(questions, answers);
    expect(r.rawScore).toBe(3);
    expect(r.weightedScore).toBe(1 + 2 + 3);
    expect(r.scorePercent).toBe(10);
    expect(r.breakdown.easy).toEqual({ correct: 1, wrong: 1, blank: 8 });
    expect(r.breakdown.medium).toEqual({ correct: 1, wrong: 0, blank: 9 });
    expect(r.breakdown.hard).toEqual({ correct: 1, wrong: 0, blank: 9 });
  });

  it("empty answers → zero", () => {
    expect(scoreAttempt(questions, []).weightedScore).toBe(0);
  });

  it("ignores answers to unknown questions", () => {
    expect(scoreAttempt(questions, [{ questionId: "x", selectedIndex: 0 }]).rawScore).toBe(0);
  });
});
