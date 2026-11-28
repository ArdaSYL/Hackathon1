"use client";

import { Badge, Button, Card, cn, Slider, Textarea, type BadgeTone } from "@/components/ui";
import { RUBRIC_KEYS, type RubricScores } from "@/lib/domain/rubric";
import { formatTimestamp } from "@/lib/domain/transcript";
import { t } from "@/lib/i18n/tr";

export const SPEAKER_COLORS = [
  "var(--color-primary)",
  "var(--color-success)",
  "var(--color-accent)",
  "var(--color-danger)",
  "#7C5CBF",
];

export interface TranscriptLine {
  id: string;
  start: number;
  studentId: string;
  name: string;
  text: string;
  highlighted: boolean;
}

/** Left 60%: merged transcript; lines quoted by a misconception are highlighted. */
export function TranscriptView({
  lines,
  colorOf,
  focusId,
}: {
  lines: TranscriptLine[];
  colorOf: (studentId: string) => string;
  focusId: string | null;
}) {
  return (
    <Card className="max-h-[75vh] overflow-y-auto p-0">
      <h2 className="sticky top-0 border-b border-border bg-surface px-5 py-3 font-semibold">
        {t.sessions.transcript}
      </h2>
      <ol className="flex flex-col">
        {lines.map((l) => (
          <li
            key={l.id}
            id={`seg-${l.id}`}
            className={cn(
              "border-l-4 px-5 py-2 text-sm transition-colors",
              l.highlighted ? "border-danger bg-danger/5" : "border-transparent",
              focusId === l.id && "bg-accent/25",
            )}
          >
            <span className="tabular mr-2 text-xs text-muted">[{formatTimestamp(l.start)}]</span>
            <span className="font-semibold" style={{ color: colorOf(l.studentId) }}>
              {l.name}:
            </span>{" "}
            {l.text}
          </li>
        ))}
      </ol>
    </Card>
  );
}

export interface GroupInsightsView {
  common_misconceptions: string[];
  uncovered_key_concepts: string[];
  discussion_quality_note: string;
}

export function GroupInsights({ insights }: { insights: GroupInsightsView | null }) {
  if (!insights) return null;
  return (
    <Card className="grid gap-4 md:grid-cols-3">
      <div>
        <p className="mb-1 text-sm font-semibold">{t.evaluation.commonMisconceptions}</p>
        <ul className="list-inside list-disc text-sm">
          {insights.common_misconceptions.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </div>
      <div>
        <p className="mb-1 text-sm font-semibold">{t.evaluation.uncoveredConcepts}</p>
        <div className="flex flex-wrap gap-1">
          {insights.uncovered_key_concepts.map((x) => (
            <Badge key={x} tone="warning">
              {x}
            </Badge>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-1 text-sm font-semibold">{t.evaluation.discussionNote}</p>
        <p className="text-sm text-muted">{insights.discussion_quality_note}</p>
      </div>
    </Card>
  );
}

export function RubricEditor({
  scores,
  onChange,
  disabled,
}: {
  scores: RubricScores;
  onChange: (s: RubricScores) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-col gap-3">
      {RUBRIC_KEYS.map((k) => (
        <Slider
          key={k}
          label={t.evaluation.rubric[k]}
          value={scores[k]}
          disabled={disabled}
          onChange={(v) => onChange({ ...scores, [k]: v })}
        />
      ))}
    </div>
  );
}

export interface MisconceptionView {
  quote: string;
  timestamp_sec: number | null;
  explanation: string;
  correct_concept: string;
  severity: "low" | "medium" | "high";
  quote_verified: boolean;
}

const SEV_TONE: Record<MisconceptionView["severity"], BadgeTone> = {
  low: "neutral",
  medium: "warning",
  high: "danger",
};

export function MisconceptionCard({
  m,
  editable,
  onJump,
  onChange,
  onDelete,
}: {
  m: MisconceptionView;
  editable: boolean;
  onJump: () => void;
  onChange: (m: MisconceptionView) => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-control border border-border p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={SEV_TONE[m.severity]}>{t.evaluation.severity[m.severity]}</Badge>
        {m.timestamp_sec !== null && (
          <button
            type="button"
            onClick={onJump}
            className="tabular text-xs font-medium text-primary underline"
          >
            {formatTimestamp(m.timestamp_sec)}
          </button>
        )}
        {!m.quote_verified && <Badge tone="warning">⚠ {t.evaluation.quoteUnverified}</Badge>}
      </div>
      <blockquote className="border-l-2 border-danger pl-3 italic">“{m.quote}”</blockquote>
      {editable ? (
        <>
          <Textarea
            label={t.evaluation.explanation}
            value={m.explanation}
            onChange={(e) => onChange({ ...m, explanation: e.target.value })}
            className="min-h-16"
          />
          <Textarea
            label={t.evaluation.correctConcept}
            value={m.correct_concept}
            onChange={(e) => onChange({ ...m, correct_concept: e.target.value })}
            className="min-h-16"
          />
          <Button size="sm" variant="ghost" className="self-start" onClick={onDelete}>
            {t.common.delete}
          </Button>
        </>
      ) : (
        <>
          <p>
            <span className="font-medium">{t.evaluation.explanation}: </span>
            {m.explanation}
          </p>
          <p className="text-success">
            <span className="font-medium">{t.evaluation.correctConcept}: </span>
            {m.correct_concept}
          </p>
        </>
      )}
    </div>
  );
}
