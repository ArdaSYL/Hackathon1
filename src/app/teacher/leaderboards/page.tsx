import { ClassCard } from "@/components/features/classes/ClassCard";
import { PageHeader } from "@/components/features/layout/AppShell";
import { EmptyState } from "@/components/ui";
import { requireTeacherPage } from "@/lib/auth";
import { t } from "@/lib/i18n/tr";
import { listTeacherClasses } from "@/lib/server/services/classes";

export default async function TeacherLeaderboardsPage() {
  const me = await requireTeacherPage();
  const classes = await listTeacherClasses(me.id);
  return (
    <>
      <PageHeader title={t.leaderboard.title} />
      {classes.length === 0 ? (
        <EmptyState title={t.classes.empty} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((c) => (
            <ClassCard
              key={c.id}
              href={`/teacher/classes/${c.id}/leaderboard`}
              title={t.classes.label(c.grade, c.section, c.name)}
              subtitle={t.leaderboard.title}
            />
          ))}
        </div>
      )}
    </>
  );
}
