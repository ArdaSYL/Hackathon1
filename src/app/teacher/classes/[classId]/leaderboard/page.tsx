import { PageHeader } from "@/components/features/layout/AppShell";
import { LeaderboardTable } from "@/components/features/leaderboard/LeaderboardTable";
import { requireTeacherPage } from "@/lib/auth";
import { t } from "@/lib/i18n/tr";
import { getLeaderboard } from "@/lib/server/services/leaderboard";

export default async function TeacherLeaderboardPage({
  params,
}: PageProps<"/teacher/classes/[classId]/leaderboard">) {
  const me = await requireTeacherPage();
  const { classId } = await params;
  const { cls, entries } = await getLeaderboard(me, classId);
  return (
    <>
      <PageHeader
        title={`${t.leaderboard.title} — ${t.classes.label(cls.grade, cls.section, cls.name)}`}
      />
      <LeaderboardTable entries={entries} />
    </>
  );
}
