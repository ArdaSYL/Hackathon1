"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Input } from "@/components/ui";
import { useApiAction } from "@/hooks/useApiAction";
import { apiFetch } from "@/lib/api/client";
import { t } from "@/lib/i18n/tr";

export function JoinClient({ initialCode }: { initialCode: string }) {
  const router = useRouter();
  const [code, setCode] = useState(initialCode);
  const { run, pending, error } = useApiAction();
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const res = await run(
          () => apiFetch<{ class: { name: string } }>("/api/join", { body: { code } }),
          {
            refresh: false,
          },
        );
        if (res) {
          router.push("/student");
          router.refresh();
        }
      }}
    >
      <Input
        label={t.join.codeLabel}
        placeholder={t.join.codePlaceholder}
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        className="tabular text-center text-xl tracking-widest"
        maxLength={8}
        required
      />
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <Button type="submit" loading={pending}>
        {t.join.submit}
      </Button>
    </form>
  );
}
