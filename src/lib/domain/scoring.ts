import {
  DIFFICULTIES,
  type AnswerForScoring,
  type Difficulty,
  type QuestionForScoring,
  type ScoreBreakdown,
} from "./types";

/** EVL-01/EVL-03 — difficulty weights (SPEC §8.2). */
export const SCORING_WEIGHTS: Record<Difficulty, number> = { easy: 1, medium: 2, hard: 3 };

export interface AttemptScore {
  rawScore: number;
  weightedScore: number;
  maxWeighted: number;
  scorePercent: number;
  breakdown: ScoreBreakdown;
}

export function emptyBreakdown(): ScoreBreakdown {
  return {
    easy: { correct: 0, wrong: 0, blank: 0 },
    medium: { correct: 0, wrong: 0, blank: 0 },
    hard: { correct: 0, wrong: 0, blank: 0 },
  };
}

export function scoreAttempt(
  questions: readonly QuestionForScoring[],
  answers: readonly AnswerForScoring[],
): AttemptScore {
  const byQuestion = new Map(answers.map((a) => [a.questionId, a.selectedIndex]));
  const breakdown = emptyBreakdown();
  let rawScore = 0;
  let weightedScore = 0;
  let maxWeighted = 0;

  for (const q of questions) {
    const w = SCORING_WEIGHTS[q.difficulty];
    maxWeighted += w;
    const selected = byQuestion.get(q.id);
    if (selected === undefined || selected === null) {
      breakdown[q.difficulty].blank++;
    } else if (selected === q.correctIndex) {
      breakdown[q.difficulty].correct++;
      rawScore++;
      weightedScore += w;
    } else {
      breakdown[q.difficulty].wrong++;
    }
  }

  const scorePercent = maxWeighted > 0 ? round2((weightedScore / maxWeighted) * 100) : 0;
  return { rawScore, weightedScore, maxWeighted, scorePercent, breakdown };
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export { DIFFICULTIES };
