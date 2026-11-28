"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { JoinCodeBox } from "@/components/features/classes/JoinCodeBox";
import { MemberList, type MemberItem } from "@/components/features/classes/MemberList";
import { TopicForm } from "@/components/features/classes/TopicForm";
import { useToast } from "@/components/ui";
import { useApiAction } from "@/hooks/useApiAction";
import { useOrigin } from "@/hooks/useOrigin";
import { apiFetch } from "@/lib/api/client";
import { t } from "@/lib/i18n/tr";

export function ClassMembersClient({
  classId,
  joinCode,
  members,
}: {
  classId: string;
  joinCode: string;
  members: MemberItem[];
}) {
  const toast = useToast();
  const { run } = useApiAction();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const origin = useOrigin();
  return (
    <div className="flex flex-col gap-6">
      <JoinCodeBox
        code={joinCode}
        inviteUrl={`${origin}/join?code=${joinCode}`}
        onCopy={(text) =>
          navigator.clipboard?.writeText(text).then(() => toast(t.common.copied, "success"))
        }
      />
      <MemberList
        members={members}
        pendingId={pendingId}
        onRemove={async (m) => {
          if (!window.confirm(t.classes.removeMemberConfirm(m.fullName))) return;
          setPendingId(m.id);
          await run(() =>
            apiFetch(`/api/classes/${classId}/members/${m.id}`, { method: "DELETE" }),
          );
          setPendingId(null);
        }}
      />
    </div>
  );
}

export function NewTopicClient({ classId }: { classId: string }) {
  const router = useRouter();
  const { run, pending } = useApiAction();
  return (
    <TopicForm
      pending={pending}
      submitLabel={t.common.create}
      onSubmit={async (v) => {
        const res = await run(
          () => apiFetch<{ topic: { id: string } }>(`/api/classes/${classId}/topics`, { body: v }),
          { refresh: false },
        );
        if (res) router.push(`/teacher/topics/${res.topic.id}`);
      }}
    />
  );
}
