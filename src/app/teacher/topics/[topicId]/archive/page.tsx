import Link from "next/link";
import { AssessmentCard } from "@/components/features/assessments/AssessmentCard";
import { PageHeader } from "@/components/features/layout/AppShell";
import { Badge, Card, EmptyState } from "@/components/ui";
import { requireTeacherPage } from "@/lib/auth";
import { splitArchived } from "@/lib/domain/archive";
import { t } from "@/lib/i18n/tr";
import { getOwnedTopic } from "@/lib/server/ownership";
import { listTopicAssessments } from "@/lib/server/services/assessments";
import { getPublishedGroups, listArchivedGroupings } from "@/lib/server/services/grouping";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * ADR-026 — teacher-only archive of a topic: closed tests, copies of replaced groupings and the
 * replaced groupings themselves. Read-only except the results links.
 */
export default async function TopicArchivePage({
  params,
}: PageProps<"/teacher/topics/[topicId]/archive">) {
  const me = await requireTeacherPage();
  const { topicId } = await params;
  const { topic } = await getOwnedTopic(createAdminClient(), me.id, topicId);
  const [assessments, published, oldGroupings] = await Promise.all([
    listTopicAssessments(me.id, topicId),
    getPublishedGroups(me.id, topicId),
    listArchivedGroupings(me.id, topicId),
  ]);
  const currentIds = new Set((published?.groups ?? []).map((g) => g.id));
  const { archived } = splitArchived(assessments, currentIds);

  return (
    <>
      <Link
        href={`/teacher/topics/${topicId}?tab=assessments`}
        className="mb-2 inline-block text-sm text-muted hover:underline"
      >
        {t.archive.back}
      </Link>
      <PageHeader
        title={`${t.archive.title} — ${topic.title}`}
        description={t.archive.description}
      />
      <div className="flex flex-col gap-8">
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">{t.archive.tests}</h2>
          {archived.length === 0 ? (
            <EmptyState title={t.archive.noTests} />
          ) : (
            archived.map((a) => (
              <AssessmentCard
                key={a.id}
                a={{
                  id: a.id,
                  title: a.title,
                  status: a.status,
                  durationMinutes: a.duration_minutes,
                  type: a.type,
                  oldGrouping: !!a.group_id && !currentIds.has(a.group_id),
                }}
                readOnly
              />
            ))
          )}
        </section>
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">{t.archive.groupings}</h2>
          {oldGroupings.length === 0 ? (
            <EmptyState title={t.archive.noGroupings} />
          ) : (
            oldGroupings.map(({ run, groups }) => (
              <Card key={run.id} className="flex flex-col gap-3">
                <h3 className="font-semibold">
                  {t.archive.groupingOf(t.common.dateTime(run.created_at))}
                </h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {groups.map((g) => (
                    <div key={g.id} className="rounded-control border border-border p-3 text-sm">
                      <p className="font-medium">{g.name}</p>
                      <p className="text-xs text-muted">
                        {g.meetingAt
                          ? t.meetings.at(t.common.dateTime(g.meetingAt))
                          : t.meetings.notSet}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {g.members.map((m) => (
                          <Badge key={m.id}>{m.fullName}</Badge>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            ))
          )}
        </section>
      </div>
    </>
  );
}
