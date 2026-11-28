import Link from "next/link";
import { ClassCard } from "@/components/features/classes/ClassCard";
import { PageHeader } from "@/components/features/layout/AppShell";
import { buttonClasses, EmptyState } from "@/components/ui";
import { requireTeacherPage } from "@/lib/auth";
import { t } from "@/lib/i18n/tr";
import { listTeacherClasses } from "@/lib/server/services/classes";

export default async function TeacherClassesPage() {
  const me = await requireTeacherPage();
  const classes = await listTeacherClasses(me.id);
  const newBtn = (
    <Link href="/teacher/classes/new" className={buttonClasses("primary")}>
      + {t.classes.newClass}
    </Link>
  );
  return (
    <>
      <PageHeader title={t.classes.title} actions={newBtn} />
      {classes.length === 0 ? (
        <EmptyState title={t.classes.empty} action={newBtn} />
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
    </>
  );
}
