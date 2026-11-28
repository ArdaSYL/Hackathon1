import { t } from "@/lib/i18n/tr";
import { DIFFICULTIES, type Difficulty } from "./types";

/** QB-05 — placement test must be exactly 10 easy + 10 medium + 10 hard. */
export const PLACEMENT_TARGET: Record<Difficulty, number> = { easy: 10, medium: 10, hard: 10 };
export const PLACEMENT_TOTAL = 30;

export type CompositionResult = { ok: true } | { ok: false; errors: string[] };

export function countByDifficulty(questions: ReadonlyArray<{ difficulty: Difficulty }>) {
  const counts: Record<Difficulty, number> = { easy: 0, medium: 0, hard: 0 };
  for (const q of questions) counts[q.difficulty]++;
  return counts;
}

export function validatePlacementComposition(
  questions: ReadonlyArray<{ id?: string; difficulty: Difficulty }>,
): CompositionResult {
  const errors: string[] = [];
  const ids = questions.map((q) => q.id).filter((id): id is string => !!id);
  if (new Set(ids).size !== ids.length) errors.push(t.assessments.duplicateQuestion);

  const counts = countByDifficulty(questions);
  for (const d of DIFFICULTIES) {
    if (counts[d] !== PLACEMENT_TARGET[d]) {
      errors.push(t.assessments.composition(t.difficulty[d], counts[d], PLACEMENT_TARGET[d]));
    }
  }
  if (questions.length !== PLACEMENT_TOTAL && errors.length === 0) {
    errors.push(t.assessments.totalMismatch(questions.length));
  }
  return errors.length ? { ok: false, errors } : { ok: true };
}

export function validateAssessmentComposition(
  type: "placement" | "post",
  questions: ReadonlyArray<{ id?: string; difficulty: Difficulty }>,
): CompositionResult {
  if (type === "placement") return validatePlacementComposition(questions);
  const ids = questions.map((q) => q.id).filter((id): id is string => !!id);
  if (new Set(ids).size !== ids.length)
    return { ok: false, errors: [t.assessments.duplicateQuestion] };
  return questions.length >= 1
    ? { ok: true }
    : { ok: false, errors: [t.assessments.postNeedsQuestion] };
}

/** Picks the first 10/10/10 questions by difficulty ("Tüm soruları otomatik seç"). */
export function autoSelectPlacement<T extends { difficulty: Difficulty }>(
  questions: readonly T[],
): T[] {
  const picked: T[] = [];
  for (const d of DIFFICULTIES) {
    picked.push(...questions.filter((q) => q.difficulty === d).slice(0, PLACEMENT_TARGET[d]));
  }
  return picked;
}
