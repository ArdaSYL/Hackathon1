import { describe, expect, it } from "vitest";
import { MockEvaluationProvider } from "@/lib/providers/llm/mock";
import { MockSttProvider } from "@/lib/providers/stt/mock";
import { assembleGroupEvaluation, prepareMeeting } from "../groupEvaluation";
import { cleanMeetingSegments } from "../transcript";

/** H-07 / ADR-022: STT → clean → mask → AI → verify → score, for one meeting recording. */
describe("mock end-to-end group evaluation pipeline", () => {
  const members = [
    { id: "s-zeynep", fullName: "Zeynep Demir" },
    { id: "s-ahmet", fullName: "Ahmet Kaya" },
    { id: "s-elif", fullName: "Elif Şahin" },
    { id: "s-mehmet", fullName: "Mehmet Çelik" },
  ];

  it("produces one verified group evaluation", async () => {
    const stt = await new MockSttProvider().transcribe();
    const segments = cleanMeetingSegments(stt.segments);
    const prepared = prepareMeeting(members, segments);
    expect(prepared.evaluable).toBe(true);
    expect(prepared.transcript).not.toMatch(/Zeynep|Ahmet|Elif|Mehmet/);

    const { output } = await new MockEvaluationProvider().evaluate({
      topicTitle: "Kuvvet ve Enerji",
      gradeLevel: 7,
      keyConcepts: ["kuvvet", "enerji dönüşümü"],
      memberCount: members.length,
      durationSec: stt.durationSec,
      transcript: prepared.transcript,
    });
    const record = assembleGroupEvaluation(output, prepared.maskMap, segments);

    expect(record.totalScore).toBe(70); // 24 + 17.5 + 12 + 16 = 69.5, rounded
    expect(record.misconceptions).toHaveLength(2);
    expect(record.misconceptions.every((m) => m.quote_verified)).toBe(true);
    expect(record.misconceptions[0].timestamp_sec).not.toBeNull();
    expect(record.missingConcepts.map((c) => c.concept)).toContain("enerji dönüşümü");
  });

  it("flags a meeting with too little speech", () => {
    const prepared = prepareMeeting(members, [{ start: 0, end: 2, text: "Merhaba arkadaşlar." }]);
    expect(prepared.evaluable).toBe(false);
  });
});
