import { Card, cn, EmptyState, Table, TBody, TD, TH, THead, TR } from "@/components/ui";
import { t } from "@/lib/i18n/tr";

export interface LeaderboardItem {
  position: number;
  studentId: string;
  fullName: string;
  meetingPoints: number;
  testPoints: number;
  totalPoints: number;
  sourceCount: number;
  isMe: boolean;
}

export function LeaderboardTable({ entries }: { entries: LeaderboardItem[] }) {
  if (!entries.length) return <EmptyState title={t.leaderboard.empty} />;
  const podium = entries.slice(0, 3);
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-3">
        {podium.map((e) => (
          <Card
            key={e.studentId}
            className={cn(
              "text-center",
              e.position === 1 && "border-accent bg-accent/10",
              e.isMe && "ring-2 ring-primary",
            )}
          >
            <p className="tabular text-3xl font-semibold">{e.position}.</p>
            <p className="font-medium">{e.fullName}</p>
            <p className="tabular text-sm text-muted">{e.totalPoints}</p>
          </Card>
        ))}
      </div>
      <Table>
        <THead>
          <tr>
            <TH>{t.leaderboard.rank}</TH>
            <TH>{t.leaderboard.student}</TH>
            <TH>{t.leaderboard.meetingPoints}</TH>
            <TH>{t.leaderboard.testPoints}</TH>
            <TH>{t.leaderboard.points}</TH>
            <TH>{t.leaderboard.sources}</TH>
          </tr>
        </THead>
        <TBody>
          {entries.map((e) => (
            <TR
              key={e.studentId}
              className={e.isMe ? "bg-primary/10" : undefined}
              aria-current={e.isMe ? "true" : undefined}
            >
              <TD className="tabular">{e.position}</TD>
              <TD className="font-medium">
                {e.fullName} {e.isMe && <span className="text-primary">{t.leaderboard.you}</span>}
              </TD>
              <TD className="tabular">{e.meetingPoints}</TD>
              <TD className="tabular">{e.testPoints}</TD>
              <TD className="tabular font-semibold">{e.totalPoints}</TD>
              <TD className="tabular">{e.sourceCount}</TD>
            </TR>
          ))}
        </TBody>
      </Table>
    </div>
  );
}
