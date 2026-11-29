"use client";

import { useMemo, useState } from "react";
import { TranscriptView, type TranscriptLine } from "@/components/features/evaluation/Evaluation";
import {
  GroupEvaluationPanel,
  type EvaluationDraft,
} from "@/components/features/evaluation/GroupEvaluationPanel";
import { Badge, Button } from "@/components/ui";
import { useApiAction } from "@/hooks/useApiAction";
import { apiFetch } from "@/lib/api/client";
import { computeTotalScore } from "@/lib/domain/rubric";
import { t } from "@/lib/i18n/tr";
import type { GroupEvaluationRow, SessionRow } from "@/types/db";

interface Detail {
  session: SessionRow;
  members: Array<{ id: string; fullName: string }>;
  segments: Array<{ id: string; start_sec: number; text: string }>;
  evaluation: GroupEvaluationRow;
}

const toDraft = (e: GroupEvaluationRow): EvaluationDraft => ({
  scores: e.scores,
  misconceptions: e.misconceptions,
  missingConcepts: e.missing_concepts,
  strengths: e.strengths,
  summary: e.summary,
});

/** ADR-022 — one evaluation for the whole meeting, shared by every group member. */
export function EvaluationContainer({ detail }: { detail: Detail }) {
  const { run, pending } = useApiAction();
  const evaluation = detail.evaluation;
  const [draft, setDraft] = useState<EvaluationDraft>(() => toDraft(evaluation));
  const [dirty, setDirty] = useState(false);
  const [focusId, setFocusId] = useState<string | null>(null);

  const lines: TranscriptLine[] = useMemo(() => {
    const flagged = new Set(
      draft.misconceptions
        .filter((m) => m.timestamp_sec !== null)
        .map((m) => Math.floor(m.timestamp_sec!)),
    );
    return detail.segments.map((s) => ({
      id: s.id,
      start: s.start_sec,
      text: s.text,
      highlighted: flagged.has(Math.floor(s.start_sec)),
    }));
  }, [detail.segments, draft.misconceptions]);

  const jump = (ts: number) => {
    const target =
      lines.reduce<TranscriptLine | null>(
        (best, l) => (l.start <= ts + 0.5 && (!best || l.start > best.start) ? l : best),
        null,
      ) ?? lines[0];
    if (!target) return;
    setFocusId(target.id);
    document
      .getElementById(`seg-${target.id}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const save = () =>
    run(() => apiFetch(`/api/evaluations/${evaluation.id}`, { method: "PATCH", body: draft }), {
      success: t.common.save,
    });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Badge tone="accent">{t.evaluation.aiBadge}</Badge>
        {evaluation.status === "suggested" && (
          <Button
            variant="secondary"
            loading={pending}
            onClick={() =>
              void run(
                () => apiFetch(`/api/sessions/${detail.session.id}/evaluate`, { method: "POST" }),
                { success: t.evaluation.reevaluate },
              ).then(() => window.location.reload())
            }
          >
            {t.evaluation.reevaluate}
          </Button>
        )}
      </div>
      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <TranscriptView lines={lines} focusId={focusId} />
        <GroupEvaluationPanel
          key={evaluation.status}
          status={evaluation.status}
          totalScore={computeTotalScore(draft.scores)}
          rationale={evaluation.score_rationale}
          discussionNote={evaluation.discussion_note}
          memberCount={detail.members.length}
          teacherEdited={evaluation.teacher_edited}
          draft={draft}
          dirty={dirty}
          pending={pending}
          onDraftChange={(d) => {
            setDraft(d);
            setDirty(true);
          }}
          onSave={async () => {
            if (await save()) setDirty(false);
          }}
          onApprove={async () => {
            if (dirty) {
              const saved = await run(
                () =>
                  apiFetch(`/api/evaluations/${evaluation.id}`, { method: "PATCH", body: draft }),
                { refresh: false },
              );
              if (!saved) return;
              setDirty(false);
            }
            await run(
              () => apiFetch(`/api/evaluations/${evaluation.id}/approve`, { method: "POST" }),
              { success: t.evaluation.approved },
            );
          }}
          onUnapprove={() =>
            void run(() =>
              apiFetch(`/api/evaluations/${evaluation.id}/unapprove`, { method: "POST" }),
            )
          }
          onJump={jump}
        />
      </div>
    </div>
  );
}
