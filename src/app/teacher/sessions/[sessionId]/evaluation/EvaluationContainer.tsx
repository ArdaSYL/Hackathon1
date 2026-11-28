"use client";

import { useMemo, useState } from "react";
import {
  GroupInsights,
  SPEAKER_COLORS,
  TranscriptView,
  type GroupInsightsView,
  type TranscriptLine,
} from "@/components/features/evaluation/Evaluation";
import {
  StudentEvaluationPanel,
  type EvaluationDraft,
} from "@/components/features/evaluation/StudentEvaluationPanel";
import { Badge, Button, Tabs } from "@/components/ui";
import { useApiAction } from "@/hooks/useApiAction";
import { apiFetch } from "@/lib/api/client";
import { computeTotalScore } from "@/lib/domain/rubric";
import { t } from "@/lib/i18n/tr";
import type { EvaluationRow, SessionRow } from "@/types/db";

interface Detail {
  session: SessionRow;
  members: Array<{ id: string; fullName: string }>;
  segments: Array<{ id: string; student_id: string | null; start_sec: number; text: string }>;
  stats: Array<{ student_id: string; speaking_seconds: number; share_percent: number }>;
  evaluations: EvaluationRow[];
}

const toDraft = (e: EvaluationRow): EvaluationDraft => ({
  scores: e.scores,
  misconceptions: e.misconceptions,
  missingConcepts: e.missing_concepts,
  strengths: e.strengths,
  summary: e.summary,
});

export function EvaluationContainer({ detail }: { detail: Detail }) {
  const { run, pending } = useApiAction();
  const members = detail.members.filter((m) =>
    detail.evaluations.some((e) => e.student_id === m.id),
  );
  const [active, setActive] = useState(members[0]?.id ?? "");
  const [drafts, setDrafts] = useState<Record<string, EvaluationDraft>>(() =>
    Object.fromEntries(detail.evaluations.map((e) => [e.student_id, toDraft(e)])),
  );
  const [dirty, setDirty] = useState<Set<string>>(new Set());
  const [focusId, setFocusId] = useState<string | null>(null);

  const colorOf = (id: string) =>
    SPEAKER_COLORS[
      Math.max(
        0,
        detail.members.findIndex((m) => m.id === id),
      ) % SPEAKER_COLORS.length
    ];
  const nameOf = (id: string | null) => detail.members.find((m) => m.id === id)?.fullName ?? "?";

  const lines: TranscriptLine[] = useMemo(() => {
    const flagged = new Set<string>();
    for (const [studentId, d] of Object.entries(drafts))
      for (const m of d.misconceptions)
        if (m.timestamp_sec !== null) flagged.add(`${studentId}@${Math.floor(m.timestamp_sec)}`);
    return detail.segments.map((s) => ({
      id: s.id,
      start: s.start_sec,
      studentId: s.student_id ?? "",
      name: nameOf(s.student_id),
      text: s.text,
      highlighted: flagged.has(`${s.student_id}@${Math.floor(s.start_sec)}`),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail.segments, drafts]);

  const jump = (studentId: string, ts: number) => {
    const own = lines.filter((l) => l.studentId === studentId);
    const target =
      own.reduce<TranscriptLine | null>(
        (best, l) => (l.start <= ts + 0.5 && (!best || l.start > best.start) ? l : best),
        null,
      ) ?? own[0];
    if (!target) return;
    setFocusId(target.id);
    document
      .getElementById(`seg-${target.id}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const evaluation = detail.evaluations.find((e) => e.student_id === active);
  const draft = drafts[active];
  const stat = detail.stats.find((s) => s.student_id === active);
  const hasSuggested = detail.evaluations.some((e) => e.status === "suggested");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Badge tone="accent">{t.evaluation.aiBadge}</Badge>
        <div className="flex gap-2">
          {hasSuggested && (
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
          {hasSuggested && (
            <Button
              loading={pending}
              onClick={() =>
                void run(
                  () =>
                    apiFetch(`/api/sessions/${detail.session.id}/approve-all`, { method: "POST" }),
                  { success: t.evaluation.approved },
                )
              }
            >
              {t.evaluation.approveAll}
            </Button>
          )}
        </div>
      </div>
      <GroupInsights insights={detail.session.group_insights as GroupInsightsView | null} />
      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <TranscriptView lines={lines} colorOf={colorOf} focusId={focusId} />
        <div className="flex flex-col gap-4">
          <Tabs
            activeId={active}
            onChange={setActive}
            items={members.map((m) => ({ id: m.id, label: m.fullName }))}
          />
          {evaluation && draft && (
            <StudentEvaluationPanel
              key={`${active}-${evaluation.status}`}
              status={evaluation.status}
              totalScore={computeTotalScore(draft.scores)}
              rationale={evaluation.score_rationale}
              speaking={stat ? { seconds: stat.speaking_seconds, share: stat.share_percent } : null}
              teacherEdited={evaluation.teacher_edited}
              draft={draft}
              dirty={dirty.has(active)}
              pending={pending}
              onDraftChange={(d) => {
                setDrafts((cur) => ({ ...cur, [active]: d }));
                setDirty((cur) => new Set(cur).add(active));
              }}
              onSave={async () => {
                const ok = await run(
                  () =>
                    apiFetch(`/api/evaluations/${evaluation.id}`, { method: "PATCH", body: draft }),
                  { success: t.common.save },
                );
                if (ok) setDirty((cur) => new Set([...cur].filter((x) => x !== active)));
              }}
              onApprove={async () => {
                if (dirty.has(active)) {
                  const saved = await run(
                    () =>
                      apiFetch(`/api/evaluations/${evaluation.id}`, {
                        method: "PATCH",
                        body: draft,
                      }),
                    { refresh: false },
                  );
                  if (!saved) return;
                  setDirty((cur) => new Set([...cur].filter((x) => x !== active)));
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
              onJump={(ts) => jump(active, ts)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
