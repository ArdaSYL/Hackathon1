import { t } from "@/lib/i18n/tr";
import type { Difficulty } from "./types";

const BASE: Record<Difficulty, number> = { easy: 3, medium: 4, hard: 4 };

export interface GroupSizeSuggestion {
  size: number;
  groupCount: number;
  rationale: string;
}

/** MTC-01 — suggest group size 2..5 from class size and topic difficulty (SPEC §8.6). */
export function suggestGroupSize(n: number, difficulty: Difficulty): GroupSizeSuggestion {
  let size = BASE[difficulty];
  if (n <= 6) size = 2;
  else if (n <= 12) size = Math.min(size, 3);
  size = Math.max(2, Math.min(5, size));
  if (n > 0) size = Math.min(size, Math.max(2, n));
  const groupCount = n > 0 ? Math.max(1, Math.floor(n / size)) : 0;
  return {
    size,
    groupCount,
    rationale: t.grouping.rationale(n, t.difficulty[difficulty], size, groupCount),
  };
}
