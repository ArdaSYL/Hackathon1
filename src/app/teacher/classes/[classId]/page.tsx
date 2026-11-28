import Link from "next/link";
import { PageHeader } from "@/components/features/layout/AppShell";
import { Badge, buttonClasses, Card, EmptyState, Tabs } from "@/components/ui";
import { requireTeacherPage } from "@/lib/auth";
import { t } from "@/lib/i18n/tr";
import { getClassDetail } from "@/lib/server/services/classes";
import { ClassMembersClient, NewTopicClient } from "./ClassDetailClient";

export default async function ClassDetailPage({
  params,
  searchParams,
}: PageProps<"/teacher/classes/[classId]">) {
  const me = await requireTeacherPage();
  const { classId } = await params;
  const tab = (await searchParams).tab === "topics" ? "topics" : "students";
  const { cls, members, topics } = await getClassDetail(me.id, classId);
  const base = `/teacher/classes/${cls.id}`;
  return (
    <>
      <PageHeader
        title={t.classes.label(cls.grade, cls.section, cls.name)}
        description={cls.term}
        actions={
          <Link href={`${base}/leaderboard`} className={buttonClasses("secondary")}>
            {t.leaderboard.title}
          </Link>
        }
      />
      <Tabs
        className="mb-6"
        activeId={tab}
        items={[
          { id: "students", label: `${t.classes.students} (${members.length})`, href: base },
          {
            id: "topics",
            label: `${t.classes.topics} (${topics.length})`,
            href: `${base}?tab=topics`,
          },
          { id: "leaderboard", label: t.leaderboard.title, href: `${base}/leaderboard` },
        ]}
      />
      {tab === "students" ? (
        <ClassMembersClient classId={cls.id} joinCode={cls.join_code} members={members} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          <div className="flex flex-col gap-3">
            {topics.length === 0 && <EmptyState title={t.topics.empty} />}
            {topics.map((tp) => (
              <Card key={tp.id} className="flex items-center justify-between gap-4">
                <div>
                  <Link href={`/teacher/topics/${tp.id}`} className="font-semibold hover:underline">
                    {tp.title}
                  </Link>
                  <p className="text-xs text-muted">{tp.key_concepts.slice(0, 5).join(", ")}</p>
                </div>
                <Badge tone="primary">{t.difficulty[tp.difficulty]}</Badge>
              </Card>
            ))}
          </div>
          <Card>
            <h2 className="mb-4 text-lg font-semibold">{t.topics.newTopic}</h2>
            <NewTopicClient classId={cls.id} />
          </Card>
        </div>
      )}
    </>
  );
}
