import Link from "next/link";
import { PageHeader } from "@/components/features/layout/AppShell";
import { TopicStepper, type TopicStep } from "@/components/features/topics/TopicStepper";
import { Badge } from "@/components/ui";
import { requireTeacherPage } from "@/lib/auth";
import { t } from "@/lib/i18n/tr";
import { listTopicAssessments } from "@/lib/server/services/assessments";
import { listQuestions } from "@/lib/server/services/questions";
import { createAdminClient } from "@/lib/supabase/admin";
import { getOwnedTopic } from "@/lib/server/ownership";
import { AssessmentsClient, QuestionsClient } from "./TopicClient";
import { GroupsTab, SessionsTab } from "./TopicTabs";

const STEPS: TopicStep[] = ["questions", "assessments", "groups", "sessions"];

export default async function TopicPage({
  params,
  searchParams,
}: PageProps<"/teacher/topics/[topicId]">) {
  const me = await requireTeacherPage();
  const { topicId } = await params;
  const rawTab = (await searchParams).tab;
  const tab: TopicStep = STEPS.includes(rawTab as TopicStep) ? (rawTab as TopicStep) : "questions";
  const { topic, cls } = await getOwnedTopic(createAdminClient(), me.id, topicId);
  const [questions, assessments] = await Promise.all([
    listQuestions(me.id, topicId),
    listTopicAssessments(me.id, topicId),
  ]);
  const base = `/teacher/topics/${topicId}`;
  const done: TopicStep[] = [];
  if (questions.length >= 30) done.push("questions");
  if (assessments.some((a) => a.type === "placement" && a.status === "closed"))
    done.push("assessments");

  return (
    <>
      <PageHeader
        title={topic.title}
        description={
          <Link href={`/teacher/classes/${cls.id}?tab=topics`} className="hover:underline">
            {t.classes.label(cls.grade, cls.section, cls.name)}
          </Link>
        }
        actions={<Badge tone="primary">{t.difficulty[topic.difficulty]}</Badge>}
      />
      <TopicStepper active={tab} done={done} hrefFor={(s) => `${base}?tab=${s}`} />
      {tab === "questions" && (
        <QuestionsClient
          topicId={topicId}
          questions={questions.map((q) => ({
            id: q.id,
            text: q.text,
            options: q.options,
            correctIndex: q.correct_index,
            difficulty: q.difficulty,
          }))}
        />
      )}
      {tab === "assessments" && (
        <AssessmentsClient
          topicId={topicId}
          defaultTitle={t.assessments.defaultTitle(topic.title)}
          questions={questions.map((q) => ({
            id: q.id,
            text: q.text,
            options: q.options,
            correctIndex: q.correct_index,
            difficulty: q.difficulty,
          }))}
          assessments={assessments.map((a) => ({
            id: a.id,
            title: a.title,
            status: a.status,
            durationMinutes: a.duration_minutes,
            type: a.type,
            opensAt: a.status === "published" ? a.scheduled_start_at : null,
          }))}
        />
      )}
      {tab === "groups" && (
        <GroupsTab teacherId={me.id} topicId={topicId} topicTitle={topic.title} />
      )}
      {tab === "sessions" && <SessionsTab teacherId={me.id} topicId={topicId} />}
      {tab === "assessments" && assessments.length > 0 && (
        <p className="mt-4 text-xs text-muted">{t.monitor.lockdownNote}</p>
      )}
    </>
  );
}
