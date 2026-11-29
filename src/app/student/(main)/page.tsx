import Link from "next/link";
import { PageHeader } from "@/components/features/layout/AppShell";
import { ActiveTestCard, StudentClassCard } from "@/components/features/student/StudentCards";
import { buttonClasses, Card, EmptyState } from "@/components/ui";
import { requireStudentPage } from "@/lib/auth";
import { t } from "@/lib/i18n/tr";
import { listStudentClasses } from "@/lib/server/services/classes";
import { listStudentOpenAssessments } from "@/lib/server/services/exam";

/** Student home: live tests always on top, then one card per class (contents open inside). */
export default async function StudentHome({ searchParams }: PageProps<"/student">) {
  const me = await requireStudentPage();
  const submitted = (await searchParams).submitted;
  const classes = await listStudentClasses(me.id);
  const tests = await listStudentOpenAssessments(
    me.id,
    classes.map((c) => c.id),
  );
  const labelOf = (classId: string) => {
    const c = classes.find((x) => x.id === classId);
    return c ? t.classes.label(c.grade, c.section, c.name) : "";
  };
  const live = tests.filter((a) => a.status === "live");
  const joinBtn = (
    <Link href="/join" className={buttonClasses("secondary")}>
      {t.nav.joinClass}
    </Link>
  );
  return (
    <>
      {submitted && (
        <Card role="status" className="mb-4 border-success/40 bg-success/10 font-medium">
          {submitted === "timeup" ? t.exam.timeUp : t.studentHome.submittedBanner}
        </Card>
      )}
      {live.length > 0 && (
        <section className="mb-8 flex flex-col gap-3">
          <h2 className="text-lg font-semibold">{t.studentHome.liveTitle}</h2>
          {live.map((a) => (
            <ActiveTestCard key={a.id} test={a} classLabel={labelOf(a.classId)} />
          ))}
        </section>
      )}
      <PageHeader title={t.studentHome.classesTitle} actions={joinBtn} />
      {classes.length === 0 ? (
        <EmptyState title={t.classes.emptyStudent} action={joinBtn} />
      ) : (
        <div className="flex flex-col gap-3">
          {classes.map((c) => (
            <StudentClassCard
              key={c.id}
              cls={{
                id: c.id,
                label: t.classes.label(c.grade, c.section, c.name),
                term: c.term,
                liveCount: tests.filter((a) => a.classId === c.id && a.status === "live").length,
                upcomingCount: tests.filter((a) => a.classId === c.id && a.status === "published")
                  .length,
              }}
            />
          ))}
        </div>
      )}
    </>
  );
}
