/** Shared domain types (pure; no Supabase/Next imports). */
export type Difficulty = "easy" | "medium" | "hard";
export const DIFFICULTIES: readonly Difficulty[] = ["easy", "medium", "hard"] as const;

export type Tier = "high" | "mid" | "low";

export interface QuestionForScoring {
  id: string;
  difficulty: Difficulty;
  correctIndex: number;
}

export interface AnswerForScoring {
  questionId: string;
  selectedIndex: number | null;
}

export interface DifficultyBreakdown {
  correct: number;
  wrong: number;
  blank: number;
}

export type ScoreBreakdown = Record<Difficulty, DifficultyBreakdown>;

export interface TranscriptSegment {
  studentId: string;
  start: number;
  end: number;
  text: string;
}
