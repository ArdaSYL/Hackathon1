import { describe, expect, it } from "vitest";
import {
  findForbiddenKeys,
  toStudentAssessmentDTO,
  toStudentAttemptDTO,
  toStudentGroupDTO,
  toStudentQuestionDTO,
} from "../student";

describe("student DTOs never leak secrets (SPEC §7.3)", () => {
  it("question DTO has no correct_index", () => {
    const dto = toStudentQuestionDTO({
      id: "q",
      position: 1,
      text: "Soru?",
      options: ["a", "b", "c", "d", "e"],
      correct_index: 3,
      difficulty: "hard",
    } as never);
    expect(Object.keys(dto).sort()).toEqual(["id", "options", "position", "text"]);
    expect(findForbiddenKeys(dto)).toEqual([]);
    expect(JSON.stringify(dto)).not.toMatch(/correct|difficulty/);
  });

  it("attempt DTO has no score fields", () => {
    const dto = toStudentAttemptDTO(
      {
        id: "a",
        assessment_id: "x",
        status: "submitted",
        started_at: "2026-01-01T00:00:00Z",
        submitted_at: null,
        answered_count: 3,
        raw_score: 10,
        weighted_score: 20,
        score_percent: 33.3,
        breakdown: { easy: {} },
        violation_count: 2,
      } as never,
      [{ question_id: "q", selected_index: 1, is_correct: true } as never],
    );
    expect(findForbiddenKeys(dto)).toEqual([]);
    expect(JSON.stringify(dto)).not.toMatch(/score|breakdown|correct|violation/);
  });

  it("assessment and group DTOs are allow-listed", () => {
    const a = toStudentAssessmentDTO(
      {
        id: "a",
        title: "T",
        status: "live",
        started_at: null,
        ends_at: null,
        duration_minutes: 40,
        class_id: "c",
      } as never,
      30,
    );
    expect(Object.keys(a).sort()).toEqual([
      "durationMinutes",
      "endsAt",
      "id",
      "opensAt",
      "questionCount",
      "startedAt",
      "status",
      "title",
    ]);
    const g = toStudentGroupDTO({
      groupName: "Grup 1",
      topicTitle: "Kuvvet",
      meetingAt: "2026-12-01T10:00:00.000Z",
      selfId: "me",
      members: [
        { id: "me", fullName: "Ben", tier: "high", weightedScore: 50 } as never,
        { id: "o", fullName: "Arkadaş", tier: "low", weightedScore: 5 } as never,
      ],
      materialLinks: [{ title: "PhET", url: "https://phet.colorado.edu" }, "bad"],
    });
    expect(g.teammates).toEqual([{ id: "o", fullName: "Arkadaş" }]);
    expect(g.materialLinks).toHaveLength(1);
    expect(g.meetingAt).toBe("2026-12-01T10:00:00.000Z");
    expect(findForbiddenKeys(g)).toEqual([]);
  });

  it("findForbiddenKeys detects nested leaks", () => {
    expect(findForbiddenKeys({ a: [{ b: { correct_index: 1 } }] })).toEqual([
      "$.a[0].b.correct_index",
    ]);
  });
});
