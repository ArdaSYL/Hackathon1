import { describe, expect, it } from "vitest";
import { percentOf, postTestPoints, scoreAttempt } from "../scoring";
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

describe("scoreAttempt (EVL-01/03, ADR-019)", () => {
  it("one point per correct answer; max = number of questions", () => {
    const all = questions.map((q) => ({ questionId: q.id, selectedIndex: q.correctIndex }));
    expect(scoreAttempt(questions, all)).toMatchObject({
      rawScore: 30,
      maxScore: 30,
      scorePercent: 100,
    });
  });

  it("difficulty does not change the points", () => {
    const oneEasy = scoreAttempt(questions, [{ questionId: "e0", selectedIndex: 0 }]);
    const oneHard = scoreAttempt(questions, [{ questionId: "h0", selectedIndex: 2 }]);
    expect(oneEasy.rawScore).toBe(1);
    expect(oneHard.rawScore).toBe(1);
    expect(oneEasy.scorePercent).toBe(oneHard.scorePercent);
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
    expect(r.scorePercent).toBe(10);
    expect(r.breakdown.easy).toEqual({ correct: 1, wrong: 1, blank: 8 });
    expect(r.breakdown.medium).toEqual({ correct: 1, wrong: 0, blank: 9 });
    expect(r.breakdown.hard).toEqual({ correct: 1, wrong: 0, blank: 9 });
  });

  it("works for tests of any length", () => {
    const short = questions.slice(0, 4);
    const r = scoreAttempt(short, [
      { questionId: "e0", selectedIndex: 0 },
      { questionId: "e1", selectedIndex: 0 },
      { questionId: "e2", selectedIndex: 4 },
    ]);
    expect(r).toMatchObject({ rawScore: 2, maxScore: 4, scorePercent: 50 });
  });

  it("empty answers → zero", () => {
    expect(scoreAttempt(questions, []).rawScore).toBe(0);
  });

  it("ignores answers to unknown questions", () => {
    expect(scoreAttempt(questions, [{ questionId: "x", selectedIndex: 0 }]).rawScore).toBe(0);
  });
});

describe("percentOf", () => {
  it("rounds to 2 decimals and handles an empty test", () => {
    expect(percentOf(1, 3)).toBe(33.33);
    expect(percentOf(0, 0)).toBe(0);
  });
});

describe("postTestPoints (ADR-023)", () => {
  it("is the whole percentage, clamped to 0-100", () => {
    expect(postTestPoints(80)).toBe(80);
    expect(postTestPoints(66.67)).toBe(67);
    expect(postTestPoints(0)).toBe(0);
    expect(postTestPoints(120)).toBe(100);
  });
});
