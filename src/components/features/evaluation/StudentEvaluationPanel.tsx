"use client";

import { useState } from "react";
import { Badge, Button, Card, Input, Textarea } from "@/components/ui";
import type { RubricScores } from "@/lib/domain/rubric";
import { parseTimestamp } from "@/lib/domain/transcript";
import { t } from "@/lib/i18n/tr";
import { MisconceptionCard, RubricEditor, type MisconceptionView } from "./Evaluation";

export interface EvaluationDraft {
  scores: RubricScores;
  misconceptions: MisconceptionView[];
  missingConcepts: Array<{ concept: string; note: string }>;
  strengths: string[];
  summary: string;
}

export interface StudentPanelProps {
  status: "suggested" | "approved" | "not_evaluable";
  totalScore: number;
  rationale: string | null;
  speaking: { seconds: number; share: number } | null;
  teacherEdited: boolean;
  draft: EvaluationDraft;
  dirty: boolean;
  pending?: boolean;
  onDraftChange: (d: EvaluationDraft) => void;
  onSave: () => void;
  onApprove: () => void;
  onUnapprove: () => void;
  onJump: (timestampSec: number) => void;
}

/** Right 40%: one student's AI suggestion, editable until approved (SPEC §12.2/9). */
export function StudentEvaluationPanel(p: StudentPanelProps) {
  const [newMc, setNewMc] = useState({ quote: "", ts: "", explanation: "", correct: "" });
  const [newMissing, setNewMissing] = useState("");
  const editable = p.status === "suggested";
  const d = p.draft;

  if (p.status === "not_evaluable") {
    return (
      <Card className="flex flex-col gap-2">
        <Badge tone="neutral" className="self-start">
          {t.evaluation.notEvaluableBadge}
        </Badge>
        <p className="text-sm">{t.evaluation.notEvaluable}</p>
        {p.speaking && (
          <p className="text-xs text-muted">
            {t.evaluation.speaking(p.speaking.seconds, p.speaking.share)}
          </p>
        )}
      </Card>
    );
  }

  return (
    <Card className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase text-muted">{t.evaluation.totalScore}</p>
          <p className="tabular text-5xl font-semibold text-primary">{p.totalScore}</p>
          {p.speaking && (
            <p className="mt-1 text-xs text-muted">
              {t.evaluation.speaking(p.speaking.seconds, p.speaking.share)}
            </p>
          )}
        </div>
        <div className="flex flex-col items-end gap-1">
          <Badge tone={p.status === "approved" ? "success" : "accent"}>
            {p.status === "approved" ? t.evaluation.approved : t.evaluation.suggested}
          </Badge>
          {p.teacherEdited && <Badge>{t.evaluation.edited}</Badge>}
        </div>
      </div>

      <RubricEditor
        scores={d.scores}
        disabled={!editable}
        onChange={(scores) => p.onDraftChange({ ...d, scores })}
      />
      {p.rationale && (
        <p className="text-sm text-muted">
          <span className="font-medium text-text">{t.evaluation.rationale}: </span>
          {p.rationale}
        </p>
      )}

      <section className="flex flex-col gap-2">
        <h3 className="font-semibold">{t.evaluation.misconceptions}</h3>
        {d.misconceptions.length === 0 && <p className="text-sm text-muted">—</p>}
        {d.misconceptions.map((m, i) => (
          <MisconceptionCard
            key={i}
            m={m}
            editable={editable}
            onJump={() => m.timestamp_sec !== null && p.onJump(m.timestamp_sec)}
            onChange={(nm) =>
              p.onDraftChange({
                ...d,
                misconceptions: d.misconceptions.map((x, j) => (j === i ? nm : x)),
              })
            }
            onDelete={() =>
              p.onDraftChange({ ...d, misconceptions: d.misconceptions.filter((_, j) => j !== i) })
            }
          />
        ))}
        {editable && (
          <details className="rounded-control border border-dashed border-border p-3 text-sm">
            <summary className="cursor-pointer font-medium">
              {t.evaluation.addMisconception}
            </summary>
            <div className="mt-2 flex flex-col gap-2">
              <Input
                label={t.evaluation.quote}
                value={newMc.quote}
                onChange={(e) => setNewMc({ ...newMc, quote: e.target.value })}
              />
              <Input
                label={t.evaluation.timestamp}
                value={newMc.ts}
                placeholder="03:25"
                onChange={(e) => setNewMc({ ...newMc, ts: e.target.value })}
              />
              <Textarea
                label={t.evaluation.explanation}
                value={newMc.explanation}
                onChange={(e) => setNewMc({ ...newMc, explanation: e.target.value })}
                className="min-h-16"
              />
              <Textarea
                label={t.evaluation.correctConcept}
                value={newMc.correct}
                onChange={(e) => setNewMc({ ...newMc, correct: e.target.value })}
                className="min-h-16"
              />
              <Button
                size="sm"
                className="self-start"
                disabled={!newMc.quote.trim()}
                onClick={() => {
                  p.onDraftChange({
                    ...d,
                    misconceptions: [
                      ...d.misconceptions,
                      {
                        quote: newMc.quote.trim(),
                        timestamp_sec: parseTimestamp(newMc.ts),
                        explanation: newMc.explanation,
                        correct_concept: newMc.correct,
                        severity: "medium",
                        quote_verified: true,
                      },
                    ],
                  });
                  setNewMc({ quote: "", ts: "", explanation: "", correct: "" });
                }}
              >
                {t.common.add}
              </Button>
            </div>
          </details>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="font-semibold">{t.evaluation.missingConcepts}</h3>
        <ul className="flex flex-col gap-1 text-sm">
          {d.missingConcepts.map((c, i) => (
            <li key={i} className="flex items-start justify-between gap-2">
              <span>
                <Badge tone="warning">{c.concept}</Badge>{" "}
                <span className="text-muted">{c.note}</span>
              </span>
              {editable && (
                <button
                  type="button"
                  className="text-xs text-muted hover:text-danger"
                  onClick={() =>
                    p.onDraftChange({
                      ...d,
                      missingConcepts: d.missingConcepts.filter((_, j) => j !== i),
                    })
                  }
                  aria-label={`${c.concept} ${t.common.delete}`}
                >
                  ×
                </button>
              )}
            </li>
          ))}
        </ul>
        {editable && (
          <div className="flex gap-2">
            <Input
              aria-label={t.evaluation.addMissing}
              placeholder={t.evaluation.addMissing}
              value={newMissing}
              onChange={(e) => setNewMissing(e.target.value)}
            />
            <Button
              size="sm"
              variant="secondary"
              disabled={!newMissing.trim()}
              onClick={() => {
                p.onDraftChange({
                  ...d,
                  missingConcepts: [...d.missingConcepts, { concept: newMissing.trim(), note: "" }],
                });
                setNewMissing("");
              }}
            >
              {t.common.add}
            </Button>
          </div>
        )}
      </section>

      <section>
        <h3 className="mb-1 font-semibold">{t.evaluation.strengths}</h3>
        <ul className="list-inside list-disc text-sm">
          {d.strengths.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>

      <section>
        {editable ? (
          <Textarea
            label={t.evaluation.summary}
            value={d.summary}
            onChange={(e) => p.onDraftChange({ ...d, summary: e.target.value })}
          />
        ) : (
          <>
            <h3 className="mb-1 font-semibold">{t.evaluation.summary}</h3>
            <p className="text-sm">{d.summary}</p>
          </>
        )}
      </section>

      <div className="flex flex-wrap gap-2">
        {editable && (
          <>
            <Button variant="secondary" onClick={p.onSave} disabled={!p.dirty} loading={p.pending}>
              {t.evaluation.saveEdits}
            </Button>
            <Button onClick={p.onApprove} loading={p.pending}>
              {t.evaluation.approve}
            </Button>
          </>
        )}
        {p.status === "approved" && (
          <Button variant="secondary" onClick={p.onUnapprove} loading={p.pending}>
            {t.evaluation.unapprove}
          </Button>
        )}
      </div>
    </Card>
  );
}
