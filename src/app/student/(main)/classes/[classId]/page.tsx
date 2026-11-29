import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/features/layout/AppShell";
import { LeaderboardTable } from "@/components/features/leaderboard/LeaderboardTable";
import { ActiveTestCard, MyGroupCard } from "@/components/features/student/StudentCards";
import { buttonClasses, EmptyState } from "@/components/ui";
import { requireStudentPage } from "@/lib/auth";
import { t } from "@/lib/i18n/tr";
import { listStudentClasses } from "@/lib/server/services/classes";
import { listStudentOpenAssessments } from "@/lib/server/services/exam";
import { listMyGroups } from "@/lib/server/services/grouping";
import { getLeaderboard } from "@/lib/server/services/leaderboard";

/** A class from the student's side: live tests first, then upcoming tests, group, leaderboard. */
export default async function StudentClassPage({
  params,
}: PageProps<"/student/classes/[classId]">) {
  const me = await requireStudentPage();
  const { classId } = await params;
  const cls = (await listStudentClasses(me.id)).find((c) => c.id === classId);
  if (!cls) notFound();
  const [tests, groups, board] = await Promise.all([
    listStudentOpenAssessments(me.id, [classId]),
    listMyGroups(me.id, [classId]),
    getLeaderboard(me, classId),
  ]);
  const live = tests.filter((a) => a.status === "live");
  const upcoming = tests
    .filter((a) => a.status === "published")
    .sort((a, b) => (a.opensAt ?? "~").localeCompare(b.opensAt ?? "~"));

  return (
    <>
      <Link href="/student" className="mb-2 inline-block text-sm text-muted hover:underline">
        {t.studentHome.backToClasses}
      </Link>
      <PageHeader
        title={t.classes.label(cls.grade, cls.section, cls.name)}
        description={cls.term}
        actions={
          <Link
            href={`/student/classes/${classId}/leaderboard`}
            className={buttonClasses("secondary", "sm")}
          >
            {t.leaderboard.title}
          </Link>
        }
      />
      <div className="flex flex-col gap-8">
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">{t.studentHome.testsTitle}</h2>
          {live.length + upcoming.length === 0 && (
            <p className="text-sm text-muted">{t.studentHome.noTests}</p>
          )}
          {[...live, ...upcoming].map((a) => (
            <ActiveTestCard key={a.id} test={a} />
          ))}
        </section>
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">{t.studentHome.groupsTitle}</h2>
          {groups.length === 0 ? (
            <EmptyState title={t.studentHome.noGroup} />
          ) : (
            groups.map((g) => <MyGroupCard key={g.groupId} group={g} />)
          )}
        </section>
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">{t.leaderboard.title}</h2>
          <LeaderboardTable entries={board.entries} />
        </section>
      </div>
    </>
  );
}
