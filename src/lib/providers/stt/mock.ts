import s1 from "../../../../fixtures/stt/student_1.json";
import s2 from "../../../../fixtures/stt/student_2.json";
import s3 from "../../../../fixtures/stt/student_3.json";
import s4 from "../../../../fixtures/stt/student_4.json";
import type { SttInput, SttProvider, SttResult } from "./types";

/** Statically imported so the fixtures are bundled for Vercel (no fs access needed). */
export const STT_FIXTURES = [s1, s2, s3, s4] as const;

/**
 * MOCK_STT=true. Returns fixture N for the N-th student of the group in masking order
 * (ADR-010), so fixture student_2 ↔ label Öğrenci_2.
 */
export class MockSttProvider implements SttProvider {
  readonly name = "mock";

  async transcribe(input: SttInput): Promise<SttResult> {
    const idx = Math.abs(input.mockIndex ?? 0) % STT_FIXTURES.length;
    const f = STT_FIXTURES[idx];
    return {
      segments: f.segments.map((s) => ({ start: s.start, end: s.end, text: s.text })),
      language: f.language,
      durationSec: f.durationSec,
      provider: this.name,
    };
  }
}
