import { cn } from "@/components/ui";
import { OPTION_LETTERS } from "@/lib/i18n/tr";

export interface ExamQuestion {
  id: string;
  position: number;
  text: string;
  options: string[];
}

/** Large A–E option cards (SPEC §12.3/3). Presentational only. */
export function ExamQuestionView({
  question,
  selectedIndex,
  onSelect,
}: {
  question: ExamQuestion;
  selectedIndex: number | null;
  onSelect: (index: number) => void;
}) {
  return (
    <section
      aria-labelledby={`q-${question.id}`}
      className="no-select rounded-card border border-border bg-surface p-6 shadow-sm"
    >
      <h2 id={`q-${question.id}`} className="mb-6 text-lg font-medium leading-relaxed">
        <span className="tabular mr-2 text-muted">{question.position}.</span>
        {question.text}
      </h2>
      <div role="radiogroup" className="flex flex-col gap-3">
        {question.options.map((o, i) => {
          const active = selectedIndex === i;
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onSelect(i)}
              className={cn(
                "flex items-center gap-4 rounded-control border-2 px-4 py-3 text-left transition-colors",
                active ? "border-primary bg-primary/10" : "border-border hover:border-primary/50",
              )}
            >
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-semibold",
                  active ? "bg-primary text-white" : "bg-background",
                )}
              >
                {OPTION_LETTERS[i]}
              </span>
              <span>{o}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
