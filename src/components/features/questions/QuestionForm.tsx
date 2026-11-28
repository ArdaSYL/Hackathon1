"use client";

import { useState } from "react";
import { Button, Select, Textarea } from "@/components/ui";
import type { Difficulty } from "@/lib/domain/types";
import { OPTION_LETTERS, t } from "@/lib/i18n/tr";

export interface QuestionFormValues {
  text: string;
  options: string[];
  correctIndex: number;
  difficulty: Difficulty;
}

export const emptyQuestion: QuestionFormValues = {
  text: "",
  options: ["", "", "", "", ""],
  correctIndex: 0,
  difficulty: "easy",
};

export function QuestionForm({
  initial = emptyQuestion,
  onSubmit,
  onCancel,
  pending,
}: {
  initial?: QuestionFormValues;
  onSubmit: (v: QuestionFormValues) => void;
  onCancel?: () => void;
  pending?: boolean;
}) {
  const [v, setV] = useState<QuestionFormValues>(initial);
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(v);
      }}
    >
      <Textarea
        label={t.questions.text}
        value={v.text}
        onChange={(e) => setV({ ...v, text: e.target.value })}
        required
      />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">{t.questions.correct}</legend>
        {v.options.map((o, i) => (
          <label key={i} className="flex items-center gap-2">
            <input
              type="radio"
              name="correct"
              checked={v.correctIndex === i}
              onChange={() => setV({ ...v, correctIndex: i })}
              className="accent-success"
              aria-label={`${OPTION_LETTERS[i]} ${t.questions.correct}`}
            />
            <span className="w-5 font-semibold">{OPTION_LETTERS[i]}</span>
            <input
              className="h-9 flex-1 rounded-control border border-border px-3 text-sm focus:border-primary focus:outline-none"
              value={o}
              aria-label={t.questions.option(OPTION_LETTERS[i])}
              onChange={(e) =>
                setV({ ...v, options: v.options.map((x, j) => (j === i ? e.target.value : x)) })
              }
              required
            />
          </label>
        ))}
      </fieldset>
      <Select
        label={t.questions.difficulty}
        value={v.difficulty}
        onChange={(e) => setV({ ...v, difficulty: e.target.value as Difficulty })}
      >
        {(["easy", "medium", "hard"] as const).map((d) => (
          <option key={d} value={d}>
            {t.difficulty[d]}
          </option>
        ))}
      </Select>
      <div className="flex gap-2">
        <Button type="submit" loading={pending}>
          {t.common.save}
        </Button>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            {t.common.cancel}
          </Button>
        )}
      </div>
    </form>
  );
}
