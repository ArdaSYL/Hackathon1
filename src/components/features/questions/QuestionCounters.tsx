import { Badge } from "@/components/ui";
import { PLACEMENT_TARGET } from "@/lib/domain/composition";
import type { Difficulty } from "@/lib/domain/types";
import { t } from "@/lib/i18n/tr";

export function QuestionCounters({ counts }: { counts: Record<Difficulty, number> }) {
  return (
    <div className="flex flex-wrap gap-2">
      {(["easy", "medium", "hard"] as const).map((d) => (
        <Badge key={d} tone={counts[d] >= PLACEMENT_TARGET[d] ? "success" : "warning"}>
          {t.questions.counter(t.difficulty[d], counts[d], PLACEMENT_TARGET[d])}
        </Badge>
      ))}
    </div>
  );
}
