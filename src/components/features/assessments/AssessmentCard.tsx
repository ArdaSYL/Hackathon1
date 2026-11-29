"use client";

import Link from "next/link";
import { Badge, Button, buttonClasses, Card, type BadgeTone } from "@/components/ui";
import type { AssessmentStatus } from "@/types/db";
import { t } from "@/lib/i18n/tr";

export interface AssessmentItem {
  id: string;
  title: string;
  status: AssessmentStatus;
  durationMinutes: number;
  type: "placement" | "post";
  /** Scheduled opening time of a post-meeting copy (ADR-021). */
  opensAt?: string | null;
  /** Copy made for a grouping that has since been replaced (ADR-024). */
  oldGrouping?: boolean;
}

const TONE: Record<AssessmentStatus, BadgeTone> = {
  draft: "neutral",
  published: "primary",
  live: "danger",
  closed: "success",
};

export function AssessmentCard({
  a,
  onPublish,
  onStart,
  onClose,
  pending,
  readOnly = false,
}: {
  a: AssessmentItem;
  onPublish?: () => void;
  onStart?: () => void;
  onClose?: () => void;
  pending?: boolean;
  /** Archive view (ADR-026): status and results link only, no actions. */
  readOnly?: boolean;
}) {
  return (
    <Card className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <p className="font-semibold">{a.title}</p>
        <p className="text-sm text-muted">
          {t.assessments.type[a.type]} · {t.common.minutes(a.durationMinutes)}
        </p>
        {a.opensAt && (
          <p className="text-sm text-primary">
            {t.assessments.opensAt(t.common.dateTime(a.opensAt))}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {a.oldGrouping && <Badge tone="warning">{t.assessments.oldGrouping}</Badge>}
        <Badge tone={TONE[a.status]}>{t.assessments.status[a.status]}</Badge>
        {!readOnly && a.status === "draft" && (
          <Button size="sm" onClick={onPublish} loading={pending}>
            {t.assessments.publish}
          </Button>
        )}
        {!readOnly && a.status === "published" && (
          <Button size="sm" onClick={onStart} loading={pending}>
            {t.assessments.start}
          </Button>
        )}
        {!readOnly && (a.status === "live" || a.status === "published") && (
          <Link
            href={`/teacher/assessments/${a.id}/monitor`}
            className={buttonClasses("secondary", "sm")}
          >
            {t.assessments.monitor}
          </Link>
        )}
        {!readOnly && a.status === "live" && (
          <Button size="sm" variant="danger" onClick={onClose} loading={pending}>
            {t.assessments.closeTest}
          </Button>
        )}
        {(a.status === "live" || a.status === "closed") && (
          <Link
            href={`/teacher/assessments/${a.id}/results`}
            className={buttonClasses("secondary", "sm")}
          >
            {t.assessments.results}
          </Link>
        )}
      </div>
    </Card>
  );
}
