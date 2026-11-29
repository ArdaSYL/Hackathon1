import Link from "next/link";
import { Badge, buttonClasses, Card, cn } from "@/components/ui";
import { t } from "@/lib/i18n/tr";

export interface StudentTestView {
  id: string;
  title: string;
  status: "published" | "live";
  opensAt: string | null;
  endsAt: string | null;
}

/** A live test (always shown first) or an upcoming one with its opening time. */
export function ActiveTestCard({
  test,
  classLabel,
}: {
  test: StudentTestView;
  classLabel?: string;
}) {
  const live = test.status === "live";
  return (
    <Card
      className={cn(
        "flex flex-wrap items-center justify-between gap-4",
        live ? "border-danger/40 bg-danger/5" : "border-primary/30 bg-primary/5",
      )}
    >
      <div className="flex flex-col gap-1">
        <p className={cn("text-xs font-semibold uppercase", live ? "text-danger" : "text-primary")}>
          {live ? t.myGroup.liveTest : t.myGroup.upcomingTest}
          {classLabel && (
            <span className="font-normal normal-case text-muted"> · {classLabel}</span>
          )}
        </p>
        <p className="text-lg font-semibold">{test.title}</p>
        <p className="text-sm text-muted">
          {live
            ? test.endsAt && t.myGroup.endsAt(t.common.dateTime(test.endsAt))
            : test.opensAt
              ? t.myGroup.opensAt(t.common.dateTime(test.opensAt))
              : t.myGroup.waitingTeacher}
        </p>
      </div>
      <Link
        href={`/student/assessments/${test.id}`}
        className={buttonClasses(live ? "primary" : "secondary", live ? "lg" : "md")}
      >
        {t.myGroup.goToTest}
      </Link>
    </Card>
  );
}

export interface MyGroupView {
  groupName: string;
  topicTitle: string;
  meetingAt: string | null;
  teammates: Array<{ id: string; fullName: string }>;
  materialLinks: Array<{ title: string; url: string }>;
}

export function MyGroupCard({ group }: { group: MyGroupView }) {
  return (
    <Card className="flex flex-col gap-3">
      <div>
        <p className="text-xs font-semibold uppercase text-muted">{t.myGroup.title}</p>
        <p className="text-lg font-semibold">
          {group.groupName} · {group.topicTitle}
        </p>
      </div>
      <div className="rounded-control border border-border bg-background px-3 py-2 text-sm">
        <span className="font-medium">{t.myGroup.meeting}: </span>
        {group.meetingAt ? t.common.dateTime(group.meetingAt) : t.myGroup.noMeeting}
      </div>
      <div>
        <p className="text-sm font-medium">{t.myGroup.teammates}</p>
        <div className="mt-1 flex flex-wrap gap-2">
          {group.teammates.map((m) => (
            <Badge key={m.id} tone="primary">
              {m.fullName}
            </Badge>
          ))}
        </div>
      </div>
      {group.materialLinks.length > 0 && (
        <div>
          <p className="text-sm font-medium">{t.myGroup.materials}</p>
          <ul className="mt-1 list-inside list-disc text-sm">
            {group.materialLinks.map((l) => (
              <li key={l.url}>
                <a href={l.url} target="_blank" rel="noreferrer" className="text-primary underline">
                  {l.title || l.url}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

export interface StudentClassView {
  id: string;
  label: string;
  term: string;
  liveCount: number;
  upcomingCount: number;
}

/** Home: one card per class; its contents open on the class page. */
export function StudentClassCard({ cls }: { cls: StudentClassView }) {
  return (
    <Card className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">{cls.label}</h2>
        <p className="text-sm text-muted">{cls.term}</p>
        <div className="flex flex-wrap gap-2">
          {cls.liveCount > 0 && (
            <Badge tone="danger">{t.studentHome.liveCount(cls.liveCount)}</Badge>
          )}
          {cls.upcomingCount > 0 && (
            <Badge tone="primary">{t.studentHome.upcomingCount(cls.upcomingCount)}</Badge>
          )}
        </div>
      </div>
      <Link href={`/student/classes/${cls.id}`} className={buttonClasses("primary")}>
        {t.studentHome.openClass}
      </Link>
    </Card>
  );
}
