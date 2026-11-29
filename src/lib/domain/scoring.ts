import {
  DIFFICULTIES,
  type AnswerForScoring,
  type QuestionForScoring,
  type ScoreBreakdown,
} from "./types";

/**
 * EVL-01/EVL-03 — plain scoring (ADR-019): every correct answer is worth 1 point, whatever its
 * difficulty. No penalty for wrong or blank answers.
 */
export interface AttemptScore {
  /** Points = number of correctly answered questions. */
  rawScore: number;
  /** Highest possible score = number of questions in the test. */
  maxScore: number;
  scorePercent: number;
  /** Correct / wrong / blank per difficulty (shown to the teacher; not used for points). */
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

  for (const q of questions) {
    const selected = byQuestion.get(q.id);
    if (selected === undefined || selected === null) {
      breakdown[q.difficulty].blank++;
    } else if (selected === q.correctIndex) {
      breakdown[q.difficulty].correct++;
      rawScore++;
    } else {
      breakdown[q.difficulty].wrong++;
    }
  }

  const maxScore = questions.length;
  return { rawScore, maxScore, scorePercent: percentOf(rawScore, maxScore), breakdown };
}

/** Score as a percentage of the test length, rounded to 2 decimals (0 for an empty test). */
export function percentOf(score: number, maxScore: number): number {
  return maxScore > 0 ? round2((score / maxScore) * 100) : 0;
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export { DIFFICULTIES };
