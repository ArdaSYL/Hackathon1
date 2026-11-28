import Link from "next/link";
import { PageHeader } from "@/components/features/layout/AppShell";
import { ActiveTestCard, MyGroupCard } from "@/components/features/student/StudentCards";
import { buttonClasses, Card, EmptyState } from "@/components/ui";
import { requireStudentPage } from "@/lib/auth";
import { t } from "@/lib/i18n/tr";
import { listStudentClasses } from "@/lib/server/services/classes";
import { listStudentOpenAssessments } from "@/lib/server/services/exam";
import { listMyGroups } from "@/lib/server/services/grouping";

export default async function StudentHome() {
  const me = await requireStudentPage();
  const classes = await listStudentClasses(me.id);
  const classIds = classes.map((c) => c.id);
  const [tests, groups] = await Promise.all([
    listStudentOpenAssessments(me.id, classIds),
    listMyGroups(me.id, classIds),
  ]);
  const joinBtn = (
    <Link href="/join" className={buttonClasses("primary")}>
      {t.nav.joinClass}
    </Link>
  );
  return (
    <>
      <PageHeader title={t.classes.title} actions={joinBtn} />
      {classes.length === 0 ? (
        <EmptyState title={t.classes.emptyStudent} action={joinBtn} />
      ) : (
        <div className="flex flex-col gap-6">
          {classes.map((c) => (
            <section key={c.id} className="flex flex-col gap-3">
              <Card className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold">
                    {t.classes.label(c.grade, c.section, c.name)}
                  </h2>
                  <p className="text-sm text-muted">{c.term}</p>
                </div>
                <Link
                  href={`/student/classes/${c.id}/leaderboard`}
                  className={buttonClasses("secondary", "sm")}
                >
                  {t.leaderboard.title}
                </Link>
              </Card>
              {tests
                .filter((a) => a.classId === c.id)
                .map((a) => (
                  <ActiveTestCard key={a.id} id={a.id} title={a.title} live={a.status === "live"} />
                ))}
              {groups
                .filter((g) => g.classId === c.id)
                .map((g) => (
                  <MyGroupCard key={g.groupId} group={g} />
                ))}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
