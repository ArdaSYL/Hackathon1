/**
 * PTS-01/03 + ADR-023 — leaderboard = approved meeting points + post-meeting test points.
 * Pure: takes score entries and names, returns ranked rows.
 */
export type ScoreSource = "session" | "post_test";

export interface ScoreEntryInput {
  studentId: string;
  sourceType: ScoreSource;
  points: number;
}

export interface LeaderboardLine {
  position: number;
  studentId: string;
  fullName: string;
  meetingPoints: number;
  testPoints: number;
  totalPoints: number;
  sourceCount: number;
}

export function buildLeaderboard(
  entries: readonly ScoreEntryInput[],
  names: ReadonlyMap<string, string>,
): LeaderboardLine[] {
  const acc = new Map<string, { meeting: number; test: number; count: number }>();
  for (const e of entries) {
    const cur = acc.get(e.studentId) ?? { meeting: 0, test: 0, count: 0 };
    if (e.sourceType === "session") cur.meeting += e.points;
    else cur.test += e.points;
    cur.count += 1;
    acc.set(e.studentId, cur);
  }
  const lines = [...acc.entries()]
    .map(([studentId, v]) => ({
      studentId,
      fullName: names.get(studentId) ?? "",
      meetingPoints: v.meeting,
      testPoints: v.test,
      totalPoints: v.meeting + v.test,
      sourceCount: v.count,
    }))
    .sort(
      (a, b) =>
        b.totalPoints - a.totalPoints ||
        a.fullName.localeCompare(b.fullName, "tr") ||
        a.studentId.localeCompare(b.studentId),
    );
  // Competition ranking (1, 2, 2, 4), like SQL rank().
  return lines.map((l) => ({
    ...l,
    position: lines.findIndex((x) => x.totalPoints === l.totalPoints) + 1,
  }));
}
