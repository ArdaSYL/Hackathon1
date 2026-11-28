import { cn } from "@/components/ui";
import { t } from "@/lib/i18n/tr";

export function QuestionNavigator({
  total,
  current,
  answered,
  onJump,
}: {
  total: number;
  current: number;
  answered: Set<number>;
  onJump: (position: number) => void;
}) {
  return (
    <nav aria-label={t.exam.questionNav} className="flex flex-wrap justify-center gap-1.5">
      {Array.from({ length: total }, (_, i) => i + 1).map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onJump(p)}
          aria-current={p === current ? "step" : undefined}
          className={cn(
            "tabular h-8 w-8 rounded-control border text-xs font-medium",
            answered.has(p) ? "border-primary bg-primary text-white" : "border-border bg-surface",
            p === current && "ring-2 ring-accent ring-offset-1",
          )}
        >
          {p}
        </button>
      ))}
    </nav>
  );
}
