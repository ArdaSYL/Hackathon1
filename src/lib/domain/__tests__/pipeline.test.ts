import { describe, expect, it } from "vitest";
import { MockEvaluationProvider } from "@/lib/providers/llm/mock";
import { MockSttProvider } from "@/lib/providers/stt/mock";
import { assembleEvaluationRecords, prepareEvaluation } from "../evaluationAssembly";
import { sortStudentsForMasking } from "../masking";
import { computeSpeakingStats, mergeSegments } from "../transcript";

/** H-07: the whole STT → merge → mask → AI → verify → score chain in mock mode. */
describe("mock end-to-end evaluation pipeline", () => {
  it("produces the expected demo findings", async () => {
    const students = sortStudentsForMasking([
      { id: "s-zeynep", fullName: "Zeynep Demir" },
      { id: "s-ahmet", fullName: "Ahmet Kaya" },
      { id: "s-elif", fullName: "Elif Şahin" },
      { id: "s-mehmet", fullName: "Mehmet Çelik" },
    ]);
    const stt = new MockSttProvider();
    const perRecording = await Promise.all(
      students.map(async (s, i) => ({
        studentId: s.id,
        offsetSeconds: 0,
        segments: (
          await stt.transcribe({
            audio: new ArrayBuffer(0),
            filename: "x",
            language: "tr",
            mockIndex: i,
          })
        ).segments,
      })),
    );
    const segments = mergeSegments(perRecording);
    expect(segments.some((s) => s.text.includes("Altyazı"))).toBe(false);
    const stats = computeSpeakingStats(
      segments,
      students.map((s) => s.id),
    );
    const prepared = prepareEvaluation(students, segments, stats);
    expect(prepared.evaluable).toHaveLength(4);
    expect(prepared.transcript).not.toMatch(/Ahmet|Zeynep|Elif|Mehmet/);

    const { output } = await new MockEvaluationProvider().evaluate({
      topicTitle: "Kuvvet ve Enerji",
      gradeLevel: 7,
      keyConcepts: [],
      students: prepared.evaluable.map(({ label, speakingSeconds, sharePercent, wordCount }) => ({
        label,
        speakingSeconds,
        sharePercent,
        wordCount,
      })),
      transcript: prepared.transcript,
    });
    const records = assembleEvaluationRecords(prepared, output, segments);
    const second = records.find((r) => r.studentId === students[1].id)!;
    const mc = second.misconceptions[0];
    expect(mc.quote_verified).toBe(true);
    expect(mc.timestamp_sec).toBe(205); // 03:25
    expect(second.totalScore).toBe(Math.round(16 + 12.5 + 10.5 + 14));
    expect(records.every((r) => r.misconceptions.every((m) => m.quote_verified))).toBe(true);
    const fourth = records.find((r) => r.studentId === students[3].id)!;
    expect(fourth.scores.participation).toBeLessThan(5);
  });

  it("marks silent students as not evaluable", () => {
    const prepared = prepareEvaluation([{ id: "a", fullName: "A B" }], [], []);
    const recs = assembleEvaluationRecords(prepared, null, []);
    expect(recs).toEqual([
      expect.objectContaining({ studentId: "a", status: "not_evaluable", totalScore: 0 }),
    ]);
  });
});
