"use client";

import { useState } from "react";
import { Button, Input, Select, Textarea } from "@/components/ui";
import { t } from "@/lib/i18n/tr";

export interface TopicFormValues {
  title: string;
  difficulty: "easy" | "medium" | "hard";
  keyConcepts: string[];
  materialSummary: string;
  materialLinks: Array<{ title: string; url: string }>;
}

export const emptyTopic: TopicFormValues = {
  title: "",
  difficulty: "medium",
  keyConcepts: [],
  materialSummary: "",
  materialLinks: [],
};

/** Topic create/edit form with a simple tag input for key concepts (SPEC §12.2/3). */
export function TopicForm({
  initial = emptyTopic,
  onSubmit,
  pending,
  submitLabel = t.common.save,
}: {
  initial?: TopicFormValues;
  onSubmit: (v: TopicFormValues) => void;
  pending?: boolean;
  submitLabel?: string;
}) {
  const [v, setV] = useState<TopicFormValues>(initial);
  const [concept, setConcept] = useState("");
  const addConcepts = (raw: string) => {
    const parts = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length)
      setV((cur) => ({ ...cur, keyConcepts: [...new Set([...cur.keyConcepts, ...parts])] }));
    setConcept("");
  };
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ ...v, materialLinks: v.materialLinks.filter((l) => l.url.trim()) });
      }}
    >
      <Input
        label={t.topics.title}
        value={v.title}
        onChange={(e) => setV({ ...v, title: e.target.value })}
        required
      />
      <Select
        label={t.topics.difficulty}
        value={v.difficulty}
        onChange={(e) =>
          setV({ ...v, difficulty: e.target.value as TopicFormValues["difficulty"] })
        }
      >
        {(["easy", "medium", "hard"] as const).map((d) => (
          <option key={d} value={d}>
            {t.difficulty[d]}
          </option>
        ))}
      </Select>
      <div className="flex flex-col gap-2">
        <Input
          label={t.topics.keyConcepts}
          hint={t.topics.keyConceptsHint}
          value={concept}
          onChange={(e) =>
            e.target.value.endsWith(",") ? addConcepts(e.target.value) : setConcept(e.target.value)
          }
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addConcepts(concept);
            }
          }}
          onBlur={() => concept && addConcepts(concept)}
        />
        <div className="flex flex-wrap gap-2">
          {v.keyConcepts.map((c) => (
            <button
              type="button"
              key={c}
              className="rounded-full border border-border bg-background px-2.5 py-0.5 text-xs hover:border-danger"
              onClick={() => setV({ ...v, keyConcepts: v.keyConcepts.filter((x) => x !== c) })}
              aria-label={`${c} ${t.common.remove}`}
            >
              {c} ×
            </button>
          ))}
        </div>
      </div>
      <Textarea
        label={t.topics.materialSummary}
        value={v.materialSummary}
        onChange={(e) => setV({ ...v, materialSummary: e.target.value })}
      />
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">{t.topics.materialLinks}</p>
        {v.materialLinks.map((l, i) => (
          <div key={i} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_2fr_auto]">
            <Input
              aria-label={t.topics.linkTitle}
              placeholder={t.topics.linkTitle}
              value={l.title}
              onChange={(e) =>
                setV({
                  ...v,
                  materialLinks: v.materialLinks.map((x, j) =>
                    j === i ? { ...x, title: e.target.value } : x,
                  ),
                })
              }
            />
            <Input
              aria-label={t.topics.linkUrl}
              placeholder="https://"
              type="url"
              value={l.url}
              onChange={(e) =>
                setV({
                  ...v,
                  materialLinks: v.materialLinks.map((x, j) =>
                    j === i ? { ...x, url: e.target.value } : x,
                  ),
                })
              }
            />
            <Button
              variant="ghost"
              onClick={() =>
                setV({ ...v, materialLinks: v.materialLinks.filter((_, j) => j !== i) })
              }
            >
              {t.common.remove}
            </Button>
          </div>
        ))}
        <Button
          variant="secondary"
          size="sm"
          className="self-start"
          onClick={() =>
            setV({ ...v, materialLinks: [...v.materialLinks, { title: "", url: "" }] })
          }
        >
          {t.topics.addLink}
        </Button>
      </div>
      <Button type="submit" loading={pending} className="self-start">
        {submitLabel}
      </Button>
    </form>
  );
}
