"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AssessmentCard,
  type AssessmentItem,
} from "@/components/features/assessments/AssessmentCard";
import {
  PlacementBuilder,
  type PlacementDraft,
} from "@/components/features/assessments/PlacementBuilder";
import { QuestionCounters } from "@/components/features/questions/QuestionCounters";
import {
  QuestionForm,
  type QuestionFormValues,
} from "@/components/features/questions/QuestionForm";
import { QuestionList, type QuestionItem } from "@/components/features/questions/QuestionList";
import { Button, Card, Input } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { useApiAction } from "@/hooks/useApiAction";
import { apiFetch } from "@/lib/api/client";
import { countByDifficulty } from "@/lib/domain/composition";
import { fromTurkeyInputValue, postTestStartAt, toTurkeyInputValue } from "@/lib/domain/meetings";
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

type NewTestType = "placement" | "post";

/**
 * Testler tab (ADR-024): tests are listed in two sections — before the meetings (placement,
 * used for grouping) and after the meetings (one copy per group) — and the teacher can add any
 * number of tests, choosing the type explicitly.
 */
export function AssessmentsClient({
  topicId,
  questions,
  assessments,
  placementTitle,
  postTitle,
  canPostTest,
  groups,
}: {
  topicId: string;
  questions: QuestionItem[];
  assessments: AssessmentItem[];
  placementTitle: string;
  postTitle: string;
  canPostTest: boolean;
  groups: Array<{ id: string; name: string; meetingAt: string | null }>;
}) {
  const { run, pending } = useApiAction();
  const toast = useToast();
  const [type, setType] = useState<NewTestType>("placement");
  const [builderKey, setBuilderKey] = useState(0);
  const [groupIds, setGroupIds] = useState<string[]>(() => groups.map((g) => g.id));
  const toggleGroup = (id: string) =>
    setGroupIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const action = (id: string, verb: "publish" | "start" | "close") => () => {
    if (verb === "close" && !window.confirm(t.assessments.closeConfirm)) return;
    void run(() => apiFetch(`/api/assessments/${id}/${verb}`, { method: "POST" }));
  };
  const section = (kind: NewTestType) => {
    const list = assessments.filter((a) => a.type === kind);
    return (
      <section className="flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-semibold">{t.assessments.section[kind].title}</h2>
          <p className="text-sm text-muted">{t.assessments.section[kind].hint}</p>
        </div>
        {list.length === 0 && (
          <p className="text-sm text-muted">
            {t.assessments.section[kind].empty} {t.archive.seeArchive}
          </p>
        )}
        {list.map((a) => (
          <AssessmentCard
            key={a.id}
            a={a}
            pending={pending}
            onPublish={action(a.id, "publish")}
            onStart={action(a.id, "start")}
            onClose={action(a.id, "close")}
          />
        ))}
      </section>
    );
  };

  const create = async (d: PlacementDraft, publish: boolean) => {
    if (type === "post" && !groupIds.length) {
      toast(t.postTests.pickGroup, "error");
      return;
    }
    const ok =
      type === "placement"
        ? await run(
            () =>
              apiFetch(`/api/topics/${topicId}/assessments`, {
                body: { ...d, type: "placement", publish },
              }),
            { success: t.common.save },
          )
        : await run(() =>
            apiFetch<{ created: number }>(`/api/topics/${topicId}/post-tests`, {
              body: { ...d, groupIds },
            }),
          ).then((res) => {
            if (res) toast(t.postTests.created(res.created), "success");
            return res;
          });
    if (ok) setBuilderKey((k) => k + 1); // empty builder, ready for the next test
  };

  return (
    <div className="flex flex-col gap-8">
      {section("placement")}
      {section("post")}
      <Card className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">{t.assessments.newTest}</h2>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium">{t.assessments.chooseType}</legend>
          {(["placement", "post"] as const).map((k) => (
            <label
              key={k}
              className="flex cursor-pointer items-start gap-3 rounded-control border border-border p-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60"
            >
              <input
                type="radio"
                name="test-type"
                className="mt-1 accent-primary"
                checked={type === k}
                disabled={k === "post" && !canPostTest}
                aria-label={t.assessments.section[k].title}
                onChange={() => {
                  setType(k);
                  setBuilderKey((n) => n + 1);
                }}
              />
              <span>
                <span className="font-medium">{t.assessments.section[k].title}</span>
                <span className="block text-muted">
                  {k === "post" && !canPostTest
                    ? t.postTests.needsGroups
                    : t.assessments.section[k].hint}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
        {type === "post" && (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium">{t.postTests.groups}</legend>
            <p className="text-sm text-muted">{t.postTests.groupsHint}</p>
            {groups.map((g) => {
              const opens = postTestStartAt(g.meetingAt);
              return (
                <label
                  key={g.id}
                  className="flex cursor-pointer items-center gap-3 rounded-control border border-border px-3 py-2 text-sm"
                >
                  <input
                    type="checkbox"
                    className="accent-primary"
                    checked={groupIds.includes(g.id)}
                    onChange={() => toggleGroup(g.id)}
                  />
                  <span className="font-medium">{g.name}</span>
                  <span className="text-muted">
                    {opens
                      ? t.assessments.opensAt(t.common.dateTime(opens))
                      : t.assessments.waitingMeetingTime}
                  </span>
                </label>
              );
            })}
          </fieldset>
        )}
      </Card>
      <PlacementBuilder
        key={`${type}-${builderKey}`}
        questions={questions}
        defaultTitle={type === "placement" ? placementTitle : postTitle}
        pending={pending}
        heading={type === "placement" ? t.assessments.createPlacement : t.postTests.title}
        publishLabel={type === "placement" ? t.assessments.publish : t.postTests.create}
        allowDraft={type === "placement"}
        defaultDuration={type === "placement" ? 40 : 20}
        onCreate={(d, publish) => void create(d, publish)}
      />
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

/** ADR-020 — the teacher sets a group's meeting time (Turkey time). */
export function MeetingTimeEditor({
  groupId,
  meetingAt,
}: {
  groupId: string;
  meetingAt: string | null;
}) {
  const { run, pending } = useApiAction();
  const [value, setValue] = useState(toTurkeyInputValue(meetingAt));
  const save = (iso: string | null) =>
    void run(
      () => apiFetch(`/api/groups/${groupId}`, { method: "PATCH", body: { meetingAt: iso } }),
      { success: t.meetings.saved },
    );
  return (
    <div className="flex flex-col gap-2">
      <Input
        label={t.meetings.label}
        type="datetime-local"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <div className="flex gap-2">
        <Button
          size="sm"
          loading={pending}
          disabled={!fromTurkeyInputValue(value)}
          onClick={() => save(fromTurkeyInputValue(value))}
        >
          {t.meetings.save}
        </Button>
        {meetingAt && (
          <Button
            size="sm"
            variant="ghost"
            loading={pending}
            onClick={() => {
              setValue("");
              save(null);
            }}
          >
            {t.meetings.clear}
          </Button>
        )}
      </div>
    </div>
  );
}
