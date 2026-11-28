"use client";

import { useRouter } from "next/navigation";
import { ClassForm } from "@/components/features/classes/ClassForm";
import { Card } from "@/components/ui";
import { useApiAction } from "@/hooks/useApiAction";
import { apiFetch } from "@/lib/api/client";

export function NewClassClient() {
  const router = useRouter();
  const { run, pending, error } = useApiAction();
  return (
    <Card>
      <ClassForm
        pending={pending}
        error={error}
        onSubmit={async (v) => {
          const res = await run(
            () => apiFetch<{ class: { id: string } }>("/api/classes", { body: v }),
            { refresh: false },
          );
          if (res) router.push(`/teacher/classes/${res.class.id}`);
        }}
      />
    </Card>
  );
}
