"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AssessmentCard,
  type AssessmentItem,
} from "@/components/features/assessments/AssessmentCard";
import { PlacementBuilder } from "@/components/features/assessments/PlacementBuilder";
import { QuestionCounters } from "@/components/features/questions/QuestionCounters";
import {
  QuestionForm,
  type QuestionFormValues,
} from "@/components/features/questions/QuestionForm";
import { QuestionList, type QuestionItem } from "@/components/features/questions/QuestionList";
import { Button, Card, EmptyState } from "@/components/ui";
import { useApiAction } from "@/hooks/useApiAction";
import { apiFetch } from "@/lib/api/client";
import { countByDifficulty } from "@/lib/domain/composition";
import type { Difficulty } from "@/lib/domain/types";
import { t } from "@/lib/i18n/tr";

export function QuestionsClient({
  topicId,
  questions,
}: {
  topicId: string;
  questions: QuestionItem[];
}) {
  const [filter, setFilter] = useState<Difficulty | "all">("all");
  const [editing, setEditing] = useState<QuestionItem | null>(null);
  const [formKey, setFormKey] = useState(0);
  const { run, pending } = useApiAction();

  const save = async (v: QuestionFormValues) => {
    const ok = editing
      ? await run(() => apiFetch(`/api/questions/${editing.id}`, { method: "PATCH", body: v }), {
          success: t.common.save,
        })
      : await run(() => apiFetch(`/api/topics/${topicId}/questions`, { body: v }), {
          success: t.common.save,
        });
    if (ok) {
      setEditing(null);
      setFormKey((k) => k + 1);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
      <div className="flex flex-col gap-4">
        <QuestionCounters counts={countByDifficulty(questions)} />
        <QuestionList
          questions={questions}
          filter={filter}
          onFilter={setFilter}
          onEdit={(q) => {
            setEditing(q);
            setFormKey((k) => k + 1);
          }}
          onDelete={async (q) => {
            if (window.confirm(t.questions.deleteConfirm))
              await run(() => apiFetch(`/api/questions/${q.id}`, { method: "DELETE" }));
          }}
        />
      </div>
      <Card className="h-fit lg:sticky lg:top-4">
        <h2 className="mb-4 text-lg font-semibold">
          {editing ? t.common.edit : t.questions.newQuestion}
        </h2>
        <QuestionForm
          key={formKey}
          initial={
            editing
              ? {
                  text: editing.text,
                  options: editing.options,
                  correctIndex: editing.correctIndex,
                  difficulty: editing.difficulty,
                }
              : undefined
          }
          onSubmit={save}
          onCancel={
            editing
              ? () => {
                  setEditing(null);
                  setFormKey((k) => k + 1);
                }
              : undefined
          }
          pending={pending}
        />
      </Card>
    </div>
  );
}

export function AssessmentsClient({
  topicId,
  questions,
  assessments,
  defaultTitle,
}: {
  topicId: string;
  questions: QuestionItem[];
  assessments: AssessmentItem[];
  defaultTitle: string;
}) {
  const { run, pending } = useApiAction();
  const action = (id: string, verb: "publish" | "start" | "close") => () => {
    if (verb === "close" && !window.confirm(t.assessments.closeConfirm)) return;
    void run(() => apiFetch(`/api/assessments/${id}/${verb}`, { method: "POST" }));
  };
  const hasPlacement = assessments.some((a) => a.type === "placement");
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        {assessments.length === 0 && <EmptyState title={t.assessments.empty} />}
        {assessments.map((a) => (
          <AssessmentCard
            key={a.id}
            a={a}
            pending={pending}
            onPublish={action(a.id, "publish")}
            onStart={action(a.id, "start")}
            onClose={action(a.id, "close")}
          />
        ))}
      </div>
      {!hasPlacement && (
        <PlacementBuilder
          questions={questions}
          defaultTitle={defaultTitle}
          pending={pending}
          onCreate={(d, publish) =>
            void run(
              () =>
                apiFetch(`/api/topics/${topicId}/assessments`, {
                  body: { ...d, type: "placement", publish },
                }),
              {
                success: t.common.save,
              },
            )
          }
        />
      )}
    </div>
  );
}

export function CreateSessionButton({ groupId }: { groupId: string }) {
  const { run, pending } = useApiAction();
  const router = useRouter();
  return (
    <Button
      size="sm"
      variant="secondary"
      loading={pending}
      onClick={async () => {
        const res = await run(
          () =>
            apiFetch<{ session: { id: string } }>(`/api/groups/${groupId}/sessions`, {
              method: "POST",
              body: {},
            }),
          { refresh: false },
        );
        if (res) router.push(`/teacher/sessions/${res.session.id}`);
      }}
    >
      {t.sessions.create}
    </Button>
  );
}
