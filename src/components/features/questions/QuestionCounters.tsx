import { Badge } from "@/components/ui";
import type { Difficulty } from "@/lib/domain/types";
import { t } from "@/lib/i18n/tr";

/** Plain per-difficulty counts; there is no required mix any more (ADR-019). */
export function QuestionCounters({ counts }: { counts: Record<Difficulty, number> }) {
  return (
    <div className="flex flex-wrap gap-2">
      {(["easy", "medium", "hard"] as const).map((d) => (
        <Badge key={d}>{t.questions.counter(t.difficulty[d], counts[d])}</Badge>
      ))}
    </div>
  );
}
