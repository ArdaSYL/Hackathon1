"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  BalanceMeter,
  GroupCard,
  GroupingActions,
  GroupSizeSelector,
  TierLegend,
  type GroupCardMember,
} from "@/components/features/grouping/Grouping";
import { Card } from "@/components/ui";
import { useApiAction } from "@/hooks/useApiAction";
import { apiFetch } from "@/lib/api/client";
import { balanceLabel } from "@/lib/domain/grouping";
import { t } from "@/lib/i18n/tr";

interface Preview {
  suggestion: { size: number; rationale: string };
  groupSize: number;
  seed: number;
  groups: Array<{ name: string; avgScore: number; members: GroupCardMember[] }>;
  balanceDelta: number;
  /** Question count of the source test = highest possible score (ADR-019). */
  maxScore: number;
  warnings: string[];
}

export function GroupingContainer({ topicId, initial }: { topicId: string; initial: Preview }) {
  const router = useRouter();
  const [p, setP] = useState<Preview>(initial);
  const { run, pending } = useApiAction();
  const preview = async (groupSize: number, seed?: number) => {
    const next = await run(
      () =>
        apiFetch<Preview>(`/api/topics/${topicId}/groupings/preview`, {
          body: { groupSize, seed },
        }),
      { refresh: false },
    );
    if (next) setP(next);
  };
  return (
    <div className="flex flex-col gap-6">
      <Card className="grid gap-6 md:grid-cols-[2fr_1fr_auto] md:items-end">
        <GroupSizeSelector
          value={p.groupSize}
          recommended={p.suggestion.size}
          rationale={p.suggestion.rationale}
          disabled={pending}
          onChange={(n) => void preview(n, p.seed)}
        />
        <BalanceMeter delta={p.balanceDelta} label={balanceLabel(p.balanceDelta, p.maxScore)} />
        <GroupingActions
          pending={pending}
          onReshuffle={() => void preview(p.groupSize)}
          onPublish={async () => {
            const ok = await run(
              () =>
                apiFetch(`/api/topics/${topicId}/groupings`, {
                  body: { groupSize: p.groupSize, seed: p.seed, publish: true },
                }),
              {
                success: t.grouping.published,
                refresh: false,
              },
            );
            if (ok) router.push(`/teacher/topics/${topicId}?tab=groups`);
          }}
        />
      </Card>
      {p.warnings.length > 0 && (
        <ul
          role="status"
          className="rounded-card border border-warning/40 bg-warning/10 p-4 text-sm"
        >
          {p.warnings.map((w) => (
            <li key={w}>⚠ {w}</li>
          ))}
        </ul>
      )}
      <TierLegend />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {p.groups.map((g) => (
          <GroupCard key={g.name} name={g.name} avgScore={g.avgScore} members={g.members} />
        ))}
      </div>
    </div>
  );
}
