import { Badge, Button, Card, cn, type BadgeTone } from "@/components/ui";
import type { BalanceLabel } from "@/lib/domain/grouping";
import type { Tier } from "@/lib/domain/types";
import { t } from "@/lib/i18n/tr";

const DOT: Record<Tier, string> = { high: "bg-success", mid: "bg-warning", low: "bg-danger" };

export function GroupSizeSelector({
  value,
  recommended,
  rationale,
  onChange,
  disabled,
}: {
  value: number;
  recommended: number;
  rationale: string;
  onChange: (n: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">{t.grouping.groupSize}</p>
      <div role="radiogroup" className="flex gap-2">
        {[2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            disabled={disabled}
            onClick={() => onChange(n)}
            className={cn(
              "tabular relative h-10 w-14 rounded-control border text-sm font-semibold",
              value === n
                ? "border-primary bg-primary text-white"
                : "border-border bg-surface hover:border-primary",
            )}
          >
            {n}
            {n === recommended && (
              <span className="absolute -top-2 -right-2 rounded-full bg-accent px-1.5 text-[10px] text-text">
                ★
              </span>
            )}
          </button>
        ))}
      </div>
      <p className="text-xs text-muted">
        ★ {t.grouping.recommended}: {rationale}
      </p>
    </div>
  );
}

const BALANCE_TONE: Record<BalanceLabel, BadgeTone> = {
  veryGood: "success",
  good: "primary",
  bad: "danger",
};
const BALANCE_TEXT: Record<BalanceLabel, string> = {
  veryGood: t.grouping.balanceVeryGood,
  good: t.grouping.balanceGood,
  bad: t.grouping.balanceBad,
};

export function BalanceMeter({ delta, label }: { delta: number; label: BalanceLabel }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-sm font-medium">{t.grouping.balance}</p>
      <Badge tone={BALANCE_TONE[label]} className="self-start">
        {BALANCE_TEXT[label]}
      </Badge>
      <p className="text-xs text-muted">{t.grouping.balanceDelta(delta)}</p>
    </div>
  );
}

export interface GroupCardMember {
  studentId: string;
  fullName: string;
  tier: Tier;
  didNotTake: boolean;
}

/** Tier dots are teacher-only (MTC-10). */
export function GroupCard({
  name,
  avgScore,
  members,
}: {
  name: string;
  avgScore: number;
  members: GroupCardMember[];
}) {
  return (
    <Card className="p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold">{name}</h3>
        <span className="tabular text-xs text-muted">{t.grouping.avg(avgScore)}</span>
      </div>
      <ul className="flex flex-col gap-1.5">
        {members.map((m) => (
          <li key={m.studentId} className="flex items-center gap-2 text-sm">
            <span
              className={cn("h-2.5 w-2.5 rounded-full", DOT[m.tier])}
              title={t.tier[m.tier]}
              aria-label={t.tier[m.tier]}
            />
            {m.fullName}
            {m.didNotTake && <Badge className="ml-auto">{t.results.didNotTake}</Badge>}
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function TierLegend() {
  return (
    <div className="flex gap-4 text-xs text-muted">
      {(["high", "mid", "low"] as const).map((tier) => (
        <span key={tier} className="flex items-center gap-1">
          <span className={cn("h-2.5 w-2.5 rounded-full", DOT[tier])} />
          {t.tier[tier]}
        </span>
      ))}
    </div>
  );
}

export function GroupingActions({
  onReshuffle,
  onPublish,
  pending,
}: {
  onReshuffle: () => void;
  onPublish: () => void;
  pending?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" onClick={onReshuffle} loading={pending}>
        {t.grouping.reshuffle}
      </Button>
      <Button onClick={onPublish} loading={pending}>
        {t.grouping.publish}
      </Button>
    </div>
  );
}
