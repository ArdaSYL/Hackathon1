import { describe, expect, it } from "vitest";
import { validatePlacementComposition } from "@/lib/domain/composition";
import { matchRecordingToStudent } from "@/lib/domain/filenameMatch";
import { DEMO_STUDENTS, POST_TEST_QUESTIONS, PLACEMENT_QUESTIONS } from "../seed-data";

describe("seed data", () => {
  it("placement questions satisfy the 10/10/10 rule", () => {
    expect(
      validatePlacementComposition(
        PLACEMENT_QUESTIONS.map((q, i) => ({ id: String(i), difficulty: q.difficulty })),
      ),
    ).toEqual({ ok: true });
  });
  it("every question has 5 distinct options and a valid answer", () => {
    for (const q of [...PLACEMENT_QUESTIONS, ...POST_TEST_QUESTIONS]) {
      expect(q.options).toHaveLength(5);
      expect(new Set(q.options).size).toBe(5);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThanOrEqual(4);
    }
    expect(POST_TEST_QUESTIONS).toHaveLength(10);
  });
  it("correct answers are spread over A–E", () => {
    const counts = [0, 0, 0, 0, 0];
    for (const q of PLACEMENT_QUESTIONS) counts[q.correctIndex]++;
    expect(Math.min(...counts)).toBeGreaterThanOrEqual(4);
  });
  it("12 students with unique emails; the matcher tells the similar names apart", () => {
    expect(DEMO_STUDENTS).toHaveLength(12);
    expect(new Set(DEMO_STUDENTS.map((s) => s.email)).size).toBe(12);
    const students = DEMO_STUDENTS.map((s) => ({ id: s.email, fullName: s.fullName }));
    expect(matchRecordingToStudent("audioAhmetKara1234.m4a", students).studentId).toBe(
      "ogrenci10@demo.birlikte",
    );
    expect(matchRecordingToStudent("audioAhmetKaya1234.m4a", students).studentId).toBe(
      "ogrenci1@demo.birlikte",
    );
    expect(matchRecordingToStudent("audioSelinOzdemir1.m4a", students).studentId).toBe(
      "ogrenci11@demo.birlikte",
    );
  });
});
