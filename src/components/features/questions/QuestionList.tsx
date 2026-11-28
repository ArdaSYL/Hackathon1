"use client";

import { Badge, Button, Card, EmptyState, Tabs } from "@/components/ui";
import type { Difficulty } from "@/lib/domain/types";
import { OPTION_LETTERS, t } from "@/lib/i18n/tr";

export interface QuestionItem {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
  difficulty: Difficulty;
}

export function QuestionList({
  questions,
  filter,
  onFilter,
  onEdit,
  onDelete,
}: {
  questions: QuestionItem[];
  filter: Difficulty | "all";
  onFilter: (f: Difficulty | "all") => void;
  onEdit: (q: QuestionItem) => void;
  onDelete: (q: QuestionItem) => void;
}) {
  const shown = filter === "all" ? questions : questions.filter((q) => q.difficulty === filter);
  return (
    <div className="flex flex-col gap-3">
      <Tabs
        activeId={filter}
        onChange={(id) => onFilter(id as Difficulty | "all")}
        items={[
          { id: "all", label: t.questions.filterAll },
          { id: "easy", label: t.difficulty.easy },
          { id: "medium", label: t.difficulty.medium },
          { id: "hard", label: t.difficulty.hard },
        ]}
      />
      {shown.length === 0 && <EmptyState title={t.questions.empty} />}
      {shown.map((q, idx) => (
        <Card key={q.id} className="p-4">
          <div className="flex items-start justify-between gap-3">
            <p className="font-medium">
              {idx + 1}. {q.text}
            </p>
            <Badge tone="primary">{t.difficulty[q.difficulty]}</Badge>
          </div>
          <ol className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
            {q.options.map((o, i) => (
              <li
                key={i}
                className={i === q.correctIndex ? "font-semibold text-success" : "text-muted"}
              >
                {OPTION_LETTERS[i]}) {o}
              </li>
            ))}
          </ol>
          <div className="mt-3 flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => onEdit(q)}>
              {t.common.edit}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => onDelete(q)}>
              {t.common.delete}
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
}
