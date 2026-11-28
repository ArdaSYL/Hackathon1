import Link from "next/link";
import { ClassCard } from "@/components/features/classes/ClassCard";
import { PageHeader } from "@/components/features/layout/AppShell";
import { buttonClasses, EmptyState } from "@/components/ui";
import { requireTeacherPage } from "@/lib/auth";
import { t } from "@/lib/i18n/tr";
import { listTeacherClasses } from "@/lib/server/services/classes";

export default async function TeacherHome() {
  const me = await requireTeacherPage();
  const classes = await listTeacherClasses(me.id);
  return (
    <>
      <PageHeader title={t.dashboard.teacherGreeting(me.full_name)} />
      <section className="mb-8">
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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
    </>
  );
}
