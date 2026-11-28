import Link from "next/link";
import { Badge, buttonClasses, Card, EmptyState } from "@/components/ui";
import { t } from "@/lib/i18n/tr";

export function PendingEvaluationsList({
  items,
}: {
  items: Array<{ id: string; title: string; topicTitle: string }>;
}) {
  if (!items.length) return <EmptyState title={t.evaluation.nonePending} />;
  return (
    <div className="flex flex-col gap-2">
      {items.map((s) => (
        <Card key={s.id} className="flex items-center justify-between gap-3 p-4">
          <div>
            <p className="font-medium">{s.title}</p>
            <p className="text-xs text-muted">{s.topicTitle}</p>
          </div>
          <Link
            href={`/teacher/sessions/${s.id}/evaluation`}
            className={buttonClasses("secondary", "sm")}
          >
            {t.evaluation.review}
          </Link>
        </Card>
      ))}
    </div>
  );
}

export function ActiveAssessmentsList({
  items,
}: {
  items: Array<{ id: string; title: string; status: "published" | "live" }>;
}) {
  if (!items.length) return <EmptyState title={t.dashboard.noActiveTests} />;
  return (
    <div className="flex flex-col gap-2">
      {items.map((a) => (
        <Card key={a.id} className="flex items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-2">
            <p className="font-medium">{a.title}</p>
            <Badge tone={a.status === "live" ? "danger" : "primary"}>
              {t.assessments.status[a.status]}
            </Badge>
          </div>
          <Link
            href={`/teacher/assessments/${a.id}/monitor`}
            className={buttonClasses("secondary", "sm")}
          >
            {t.assessments.monitor}
          </Link>
        </Card>
      ))}
    </div>
  );
}
