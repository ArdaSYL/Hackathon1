/** AI-03 — rubric weights and total score (computed in code, never by the LLM). */
export const RUBRIC_KEYS = ["concept_accuracy", "coverage", "clarity", "participation"] as const;
export type RubricKey = (typeof RUBRIC_KEYS)[number];
export type RubricScores = Record<RubricKey, number>;

export const RUBRIC_WEIGHTS: RubricScores = {
  concept_accuracy: 0.4,
  coverage: 0.25,
  clarity: 0.15,
  participation: 0.2,
};

const clamp10 = (n: number) => Math.max(0, Math.min(10, Math.round(n)));

export function computeTotalScore(scores: RubricScores): number {
  const sum = RUBRIC_KEYS.reduce(
    (acc, k) => acc + (clamp10(scores[k]) / 10) * RUBRIC_WEIGHTS[k],
    0,
  );
  return Math.max(0, Math.min(100, Math.round(sum * 100 + 1e-9)));
}

/**
 * Future two-score view (SPEC §20.2): Konu Hakimiyeti = weighted mean of the three content
 * criteria, Katılım = participation. Both 0–100.
 */
export function toTwoScoreView(scores: RubricScores) {
  const contentKeys: RubricKey[] = ["concept_accuracy", "coverage", "clarity"];
  const wSum = contentKeys.reduce((a, k) => a + RUBRIC_WEIGHTS[k], 0);
  const mastery =
    contentKeys.reduce((a, k) => a + clamp10(scores[k]) * 10 * RUBRIC_WEIGHTS[k], 0) / wSum;
  return { subjectMastery: Math.round(mastery), participation: clamp10(scores.participation) * 10 };
}

/** AI-12 (MVP) — below these a student is `not_evaluable` and is not sent to the LLM. */
export const EVALUATION_THRESHOLDS = { minSpeakingSeconds: 30, minWords: 40 } as const;

export function isEvaluable(stat: { speakingSeconds: number; wordCount: number }): boolean {
  return (
    stat.speakingSeconds >= EVALUATION_THRESHOLDS.minSpeakingSeconds &&
    stat.wordCount >= EVALUATION_THRESHOLDS.minWords
  );
}

export function partitionEvaluable<T extends { speakingSeconds: number; wordCount: number }>(
  stats: readonly T[],
) {
  return {
    evaluable: stats.filter(isEvaluable),
    notEvaluable: stats.filter((s) => !isEvaluable(s)),
  };
}
