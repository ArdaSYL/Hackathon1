import Link from "next/link";
import { cn } from "@/components/ui";
import { t } from "@/lib/i18n/tr";

export type TopicStep = "questions" | "assessments" | "groups" | "sessions";
const STEPS: TopicStep[] = ["questions", "assessments", "groups", "sessions"];

/** Sorular → Sıralama Testi → Gruplar → Oturumlar (SPEC §12.2/4). */
export function TopicStepper({
  active,
  hrefFor,
  done = [],
}: {
  active: TopicStep;
  hrefFor: (s: TopicStep) => string;
  done?: TopicStep[];
}) {
  return (
    <ol className="mb-6 flex flex-wrap gap-2">
      {STEPS.map((s, i) => (
        <li key={s}>
          <Link
            href={hrefFor(s)}
            aria-current={s === active ? "step" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm",
              s === active
                ? "border-primary bg-primary text-white"
                : "border-border bg-surface hover:border-primary",
            )}
          >
            <span
              className={cn(
                "tabular flex h-5 w-5 items-center justify-center rounded-full text-xs",
                s === active
                  ? "bg-white/20"
                  : done.includes(s)
                    ? "bg-success text-white"
                    : "bg-background",
              )}
            >
              {done.includes(s) && s !== active ? "✓" : i + 1}
            </span>
            {t.topics.steps[s]}
          </Link>
        </li>
      ))}
    </ol>
  );
}
