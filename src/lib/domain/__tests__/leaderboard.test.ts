import { describe, expect, it } from "vitest";
import { buildLeaderboard } from "../leaderboard";

const names = new Map([
  ["a", "Ayşe"],
  ["b", "Burak"],
  ["c", "Cem"],
]);

describe("buildLeaderboard (ADR-023)", () => {
  it("adds meeting and post-test points and ranks by the total", () => {
    const rows = buildLeaderboard(
      [
        { studentId: "a", sourceType: "session", points: 70 },
        { studentId: "a", sourceType: "post_test", points: 80 },
        { studentId: "b", sourceType: "session", points: 70 },
        { studentId: "c", sourceType: "post_test", points: 90 },
      ],
      names,
    );
    expect(rows.map((r) => [r.studentId, r.meetingPoints, r.testPoints, r.totalPoints])).toEqual([
      ["a", 70, 80, 150],
      ["c", 0, 90, 90],
      ["b", 70, 0, 70],
    ]);
    expect(rows.map((r) => r.position)).toEqual([1, 2, 3]);
    expect(rows[0].sourceCount).toBe(2);
  });
  it("gives ties the same position", () => {
    const rows = buildLeaderboard(
      [
        { studentId: "a", sourceType: "session", points: 50 },
        { studentId: "b", sourceType: "post_test", points: 50 },
        { studentId: "c", sourceType: "session", points: 10 },
      ],
      names,
    );
    expect(rows.map((r) => r.position)).toEqual([1, 1, 3]);
  });
  it("is empty without entries", () => {
    expect(buildLeaderboard([], names)).toEqual([]);
  });
});
