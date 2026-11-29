/**
 * AI-03 — group rubric weights and total score (computed in code, never by the LLM).
 * Since ADR-022 a meeting is evaluated as a whole, so the fourth criterion is the group's
 * collaboration (turn-taking, questions, building on each other) instead of one student's
 * participation.
 */
export const RUBRIC_KEYS = ["concept_accuracy", "coverage", "clarity", "collaboration"] as const;
export type RubricKey = (typeof RUBRIC_KEYS)[number];
export type RubricScores = Record<RubricKey, number>;

export const RUBRIC_WEIGHTS: RubricScores = {
  concept_accuracy: 0.4,
  coverage: 0.25,
  clarity: 0.15,
  collaboration: 0.2,
};

const clamp10 = (n: number) => Math.max(0, Math.min(10, Math.round(n)));

export function computeTotalScore(scores: RubricScores): number {
  const sum = RUBRIC_KEYS.reduce(
    (acc, k) => acc + (clamp10(scores[k]) / 10) * RUBRIC_WEIGHTS[k],
    0,
  );
  return Math.max(0, Math.min(100, Math.round(sum * 100 + 1e-9)));
}

/** AI-12 — below this a meeting transcript is too short to evaluate and is not sent to the LLM. */
export const MIN_MEETING_WORDS = 80;

export function isMeetingEvaluable(wordCount: number): boolean {
  return wordCount >= MIN_MEETING_WORDS;
}
