import Link from "next/link";
import { Badge, buttonClasses, Card, EmptyState, type BadgeTone } from "@/components/ui";
import { t } from "@/lib/i18n/tr";
import { listTopicAssessments } from "@/lib/server/services/assessments";
import { getPublishedGroups } from "@/lib/server/services/grouping";
import { listQuestions } from "@/lib/server/services/questions";
import { listTopicSessions } from "@/lib/server/services/sessions";
import type { AssessmentRow, SessionStatus } from "@/types/db";
import { CreateSessionButton, MeetingTimeEditor, PostTestClient } from "./TopicClient";

function postTestLine(a: AssessmentRow | undefined) {
  if (!a) return null;
  if (a.status === "published")
    return a.scheduled_start_at
      ? t.meetings.postTestAt(t.common.dateTime(a.scheduled_start_at))
      : t.meetings.postTestWaiting;
  return `${t.postTests.title}: ${t.assessments.status[a.status]}`;
}

export async function GroupsTab({
  teacherId,
  topicId,
  topicTitle,
}: {
  teacherId: string;
  topicId: string;
  topicTitle: string;
}) {
  const [published, assessments, questions] = await Promise.all([
    getPublishedGroups(teacherId, topicId),
    listTopicAssessments(teacherId, topicId),
    listQuestions(teacherId, topicId),
  ]);
  const link = (
    <Link href={`/teacher/topics/${topicId}/grouping`} className={buttonClasses("primary")}>
      {t.grouping.goToGrouping}
    </Link>
  );
  if (!published) return <EmptyState title={t.grouping.noPublished} action={link} />;
  const groupIds = new Set(published.groups.map((g) => g.id));
  const postTests = assessments.filter(
    (a) => a.type === "post" && a.group_id && groupIds.has(a.group_id),
  );
  const postTestFor = (groupId: string) => postTests.find((a) => a.group_id === groupId);
  const hasPostTests = postTests.length > 0;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{t.grouping.publishedGroups}</h2>
        {link}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {published.groups.map((g) => (
          <Card key={g.id} className="flex flex-col gap-3 p-4">
            <h3 className="font-semibold">{g.name}</h3>
            <ul className="text-sm">
              {g.members.map((m) => (
                <li key={m.id}>{m.fullName}</li>
              ))}
            </ul>
            <MeetingTimeEditor groupId={g.id} meetingAt={g.meetingAt} />
            {postTestFor(g.id) && (
              <p className="text-sm text-muted">{postTestLine(postTestFor(g.id))}</p>
            )}
            <CreateSessionButton groupId={g.id} />
          </Card>
        ))}
      </div>
      {!hasPostTests && (
        <PostTestClient
          topicId={topicId}
          defaultTitle={t.postTests.defaultTitle(topicTitle)}
          questions={questions.map((q) => ({
            id: q.id,
            text: q.text,
            options: q.options,
            correctIndex: q.correct_index,
            difficulty: q.difficulty,
          }))}
        />
      )}
    </div>
  );
}

export const SESSION_TONE: Record<SessionStatus, BadgeTone> = {
  draft: "neutral",
  uploaded: "primary",
  transcribing: "warning",
  transcribed: "primary",
  evaluating: "warning",
  evaluated: "accent",
  approved: "success",
  failed: "danger",
};

export async function SessionsTab({ teacherId, topicId }: { teacherId: string; topicId: string }) {
  const sessions = await listTopicSessions(teacherId, topicId);
  if (!sessions.length) return <EmptyState title={t.sessions.empty} />;
  return (
    <div className="flex flex-col gap-3">
      {sessions.map((s) => (
        <Card key={s.id} className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link href={`/teacher/sessions/${s.id}`} className="font-semibold hover:underline">
              {s.title}
            </Link>
            <p className="text-sm text-muted">
              {s.groupName}
              {s.meetingAt && ` · ${t.meetings.at(t.common.dateTime(s.meetingAt))}`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone={SESSION_TONE[s.status]}>{t.sessions.status[s.status]}</Badge>
            {["evaluated", "approved"].includes(s.status) && (
              <Link
                href={`/teacher/sessions/${s.id}/evaluation`}
                className={buttonClasses("secondary", "sm")}
              >
                {t.evaluation.review}
              </Link>
            )}
          </div>
        </Card>
      ))}
    </div>
  );
}
