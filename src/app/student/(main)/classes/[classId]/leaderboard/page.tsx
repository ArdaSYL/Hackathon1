import { PageHeader } from "@/components/features/layout/AppShell";
import { LeaderboardTable } from "@/components/features/leaderboard/LeaderboardTable";
import { requireStudentPage } from "@/lib/auth";
import { t } from "@/lib/i18n/tr";
import { getLeaderboard } from "@/lib/server/services/leaderboard";

export default async function StudentLeaderboardPage({
  params,
}: PageProps<"/student/classes/[classId]/leaderboard">) {
  const me = await requireStudentPage();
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
