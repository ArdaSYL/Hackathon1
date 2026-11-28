import Link from "next/link";
import { ClassCard } from "@/components/features/classes/ClassCard";
import {
  ActiveAssessmentsList,
  PendingEvaluationsList,
} from "@/components/features/dashboard/Dashboard";
import { PageHeader } from "@/components/features/layout/AppShell";
import { buttonClasses, EmptyState } from "@/components/ui";
import { requireTeacherPage } from "@/lib/auth";
import { t } from "@/lib/i18n/tr";
import { listTeacherClasses } from "@/lib/server/services/classes";
import { listPendingEvaluations } from "@/lib/server/services/evaluation";
import { listTeacherOpenAssessments } from "@/lib/server/services/exam";

export default async function TeacherHome() {
  const me = await requireTeacherPage();
  const [classes, pending, open] = await Promise.all([
    listTeacherClasses(me.id),
    listPendingEvaluations(me.id),
    listTeacherOpenAssessments(me.id),
  ]);
  return (
    <>
      <PageHeader title={t.dashboard.teacherGreeting(me.full_name)} />
      <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
        <section>
          <h2 className="mb-3 text-lg font-semibold">{t.classes.title}</h2>
          {classes.length === 0 ? (
            <EmptyState
              title={t.classes.empty}
              action={
                <Link href="/teacher/classes/new" className={buttonClasses("primary")}>
                  + {t.classes.newClass}
                </Link>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {classes.map((c) => (
                <ClassCard
                  key={c.id}
                  href={`/teacher/classes/${c.id}`}
                  title={t.classes.label(c.grade, c.section, c.name)}
                  subtitle={c.term}
                  meta={t.classes.studentCount(c.studentCount)}
                />
              ))}
            </div>
          )}
        </section>
        <div className="flex flex-col gap-6">
          <section>
            <h2 className="mb-3 text-lg font-semibold">{t.evaluation.pendingList}</h2>
            <PendingEvaluationsList items={pending} />
          </section>
          <section>
            <h2 className="mb-3 text-lg font-semibold">{t.dashboard.activeTests}</h2>
            <ActiveAssessmentsList items={open} />
          </section>
        </div>
      </div>
    </>
  );
}
