import {
  Badge,
  Card,
  EmptyState,
  Table,
  TBody,
  TD,
  TH,
  THead,
  TR,
  type BadgeTone,
} from "@/components/ui";
import type { ScoreBreakdown, Tier } from "@/lib/domain/types";
import { t } from "@/lib/i18n/tr";

export interface ResultRow {
  studentId: string;
  fullName: string;
  rank: number;
  tier: Tier | null;
  /** Points = number of correct answers (ADR-019). */
  rawScore: number;
  scorePercent: number;
  breakdown: ScoreBreakdown | null;
  violationCount: number;
}

export const TIER_TONE: Record<Tier, BadgeTone> = {
  high: "success",
  mid: "warning",
  low: "danger",
};

const dyb = (b?: { correct: number; wrong: number; blank: number }) =>
  b ? `${b.correct}-${b.wrong}-${b.blank}` : "—";

export function ResultsTable({ rows }: { rows: ResultRow[] }) {
  if (!rows.length) return <EmptyState title={t.results.empty} />;
  return (
    <Table>
      <THead>
        <tr>
          <TH>{t.results.rank}</TH>
          <TH>{t.results.student}</TH>
          <TH>{t.results.correct}</TH>
          <TH>{t.results.percent}</TH>
          <TH>{t.results.breakdown}</TH>
          <TH>{t.results.tier}</TH>
          <TH>{t.results.violations}</TH>
        </tr>
      </THead>
      <TBody>
        {rows.map((r) => (
          <TR key={r.studentId}>
            <TD className="tabular">{r.rank || "—"}</TD>
            <TD className="font-medium">{r.fullName}</TD>
            <TD className="tabular">{r.rawScore}</TD>
            <TD className="tabular">{r.scorePercent.toFixed(1)}</TD>
            <TD className="tabular text-xs">
              {dyb(r.breakdown?.easy)} / {dyb(r.breakdown?.medium)} / {dyb(r.breakdown?.hard)}
            </TD>
            <TD>{r.tier ? <Badge tone={TIER_TONE[r.tier]}>{t.tier[r.tier]}</Badge> : "—"}</TD>
            <TD>
              {r.violationCount > 0 ? (
                <Badge tone="danger">{r.violationCount}</Badge>
              ) : (
                <span className="text-muted">0</span>
              )}
            </TD>
          </TR>
        ))}
      </TBody>
    </Table>
  );
}

export function ResultsSummary({
  summary,
  maxScore,
}: {
  summary: { count: number; average: number; median: number; max: number; min: number };
  /** Number of questions = highest possible score. */
  maxScore: number;
}) {
  const items = [
    [t.results.average, summary.average],
    [t.results.median, summary.median],
    [t.results.max, summary.max],
    [t.results.min, summary.min],
  ] as const;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map(([label, v]) => (
        <Card key={label} className="p-4">
          <p className="text-xs uppercase text-muted">{label}</p>
          <p className="tabular text-2xl font-semibold">
            {v}
            <span className="text-sm font-normal text-muted"> / {maxScore}</span>
          </p>
        </Card>
      ))}
    </div>
  );
}

export function DidNotTakeList({
  students,
}: {
  students: Array<{ studentId: string; fullName: string }>;
}) {
  if (!students.length) return null;
  return (
    <Card>
      <h2 className="mb-2 font-semibold">{t.results.didNotTake}</h2>
      <div className="flex flex-wrap gap-2">
        {students.map((s) => (
          <Badge key={s.studentId}>{s.fullName}</Badge>
        ))}
      </div>
    </Card>
  );
}
