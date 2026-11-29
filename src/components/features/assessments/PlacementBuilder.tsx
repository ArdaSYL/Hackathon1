"use client";

import { useMemo, useState } from "react";
import { Badge, Button, Card, Input } from "@/components/ui";
import { countByDifficulty, validateAssessmentComposition } from "@/lib/domain/composition";
import { t } from "@/lib/i18n/tr";
import { QuestionCounters } from "../questions/QuestionCounters";
import type { QuestionItem } from "../questions/QuestionList";

export interface PlacementDraft {
  title: string;
  durationMinutes: number;
  questionIds: string[];
}

/**
 * Question picker (any length, ADR-019) + live validation + title/duration + publish
 * (SPEC §12.2/4). Used for the placement test and, with another heading, the post-meeting test.
 */
export function PlacementBuilder({
  questions,
  defaultTitle,
  onCreate,
  pending,
  heading = t.assessments.createPlacement,
  hint,
  publishLabel = t.assessments.publish,
  allowDraft = true,
  defaultDuration = 40,
}: {
  questions: QuestionItem[];
  defaultTitle: string;
  onCreate: (d: PlacementDraft, publish: boolean) => void;
  pending?: boolean;
  heading?: string;
  hint?: string;
  publishLabel?: string;
  allowDraft?: boolean;
  defaultDuration?: number;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [title, setTitle] = useState(defaultTitle);
  const [duration, setDuration] = useState(defaultDuration);
  const picked = useMemo(
    () => questions.filter((q) => selected.includes(q.id)),
    [questions, selected],
  );
  const validation = validateAssessmentComposition(picked);
  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const draft = {
    title,
    durationMinutes: duration,
    questionIds: questions.filter((q) => selected.includes(q.id)).map((q) => q.id),
  };

  return (
    <Card className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold">{heading}</h2>
        {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setSelected(questions.map((q) => q.id))}
        >
          {t.assessments.selectAll}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={!selected.length}
          onClick={() => setSelected([])}
        >
          {t.assessments.clearSelection}
        </Button>
        <span className="text-sm text-muted">{t.assessments.selected(selected.length)}</span>
        <QuestionCounters counts={countByDifficulty(picked)} />
      </div>
      <div role="status" className="text-sm">
        {validation.ok ? (
          <Badge tone="success">{t.assessments.validationOk(picked.length)}</Badge>
        ) : (
          <ul className="flex flex-col gap-1 text-danger">
            {validation.errors.map((e) => (
              <li key={e}>• {e}</li>
            ))}
          </ul>
        )}
      </div>
      <div className="max-h-72 overflow-y-auto rounded-control border border-border">
        {questions.map((q) => (
          <label
            key={q.id}
            className="flex cursor-pointer items-start gap-3 border-b border-border px-3 py-2 text-sm last:border-b-0 hover:bg-background"
          >
            <input
              type="checkbox"
              className="mt-1 accent-primary"
              checked={selected.includes(q.id)}
              onChange={() => toggle(q.id)}
            />
            <span className="flex-1">{q.text}</span>
            <Badge>{t.difficulty[q.difficulty]}</Badge>
          </label>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <Input
          label={t.assessments.testTitle}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <Input
          label={t.assessments.duration}
          type="number"
          min={1}
          max={240}
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value))}
        />
      </div>
      <div className="flex gap-2">
        <Button disabled={!validation.ok} loading={pending} onClick={() => onCreate(draft, true)}>
          {publishLabel}
        </Button>
        {allowDraft && (
          <Button
            variant="secondary"
            disabled={!selected.length}
            loading={pending}
            onClick={() => onCreate(draft, false)}
          >
            {t.grouping.saveDraft}
          </Button>
        )}
      </div>
    </Card>
  );
}
