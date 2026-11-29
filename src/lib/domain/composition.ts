import { t } from "@/lib/i18n/tr";
import type { Difficulty } from "./types";

export type CompositionResult = { ok: true } | { ok: false; errors: string[] };

export function countByDifficulty(questions: ReadonlyArray<{ difficulty: Difficulty }>) {
  const counts: Record<Difficulty, number> = { easy: 0, medium: 0, hard: 0 };
  for (const q of questions) counts[q.difficulty]++;
  return counts;
}

/**
 * QB-05 — the teacher decides the test length and the difficulty mix (ADR-019): any test
 * (placement or post) needs at least one question and no question twice.
 */
export function validateAssessmentComposition(
  questions: ReadonlyArray<{ id?: string; difficulty: Difficulty }>,
): CompositionResult {
  const ids = questions.map((q) => q.id).filter((id): id is string => !!id);
  if (new Set(ids).size !== ids.length)
    return { ok: false, errors: [t.assessments.duplicateQuestion] };
  return questions.length >= 1
    ? { ok: true }
    : { ok: false, errors: [t.assessments.needsQuestion] };
}
