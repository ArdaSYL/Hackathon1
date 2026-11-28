"use client";

import { useState } from "react";
import { Button, Input, Select } from "@/components/ui";
import { t } from "@/lib/i18n/tr";

export interface ClassFormValues {
  name: string;
  grade: number;
  section: string;
  term: string;
}

export function ClassForm({
  onSubmit,
  pending,
  error,
}: {
  onSubmit: (v: ClassFormValues) => void;
  pending?: boolean;
  error?: string | null;
}) {
  const [v, setV] = useState<ClassFormValues>({
    name: "",
    grade: 7,
    section: "A",
    term: "2026-2027 Güz",
  });
  return (
    <form
      className="flex max-w-lg flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(v);
      }}
    >
      <Input
        label={t.classes.name}
        value={v.name}
        onChange={(e) => setV({ ...v, name: e.target.value })}
        placeholder="Fen Bilimleri"
        required
      />
      <Select
        label={t.classes.grade}
        value={v.grade}
        onChange={(e) => setV({ ...v, grade: Number(e.target.value) })}
      >
        {Array.from({ length: 8 }, (_, i) => i + 5).map((g) => (
          <option key={g} value={g}>
            {g}
          </option>
        ))}
      </Select>
      <Input
        label={t.classes.section}
        value={v.section}
        onChange={(e) => setV({ ...v, section: e.target.value })}
        required
      />
      <Input
        label={t.classes.term}
        value={v.term}
        onChange={(e) => setV({ ...v, term: e.target.value })}
        required
      />
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <Button type="submit" loading={pending}>
        {t.common.create}
      </Button>
    </form>
  );
}
