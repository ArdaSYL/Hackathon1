import meeting from "../../../../fixtures/stt/meeting.json";
import type { SttProvider, SttResult } from "./types";

/** Statically imported so the fixture is bundled for Vercel (no fs access needed). */
export const STT_MEETING_FIXTURE = meeting;

/** MOCK_STT=true. Returns the demo meeting transcript (one recording per meeting, ADR-022). */
export class MockSttProvider implements SttProvider {
  readonly name = "mock";

  async transcribe(): Promise<SttResult> {
    return {
      segments: meeting.segments.map((s) => ({ start: s.start, end: s.end, text: s.text })),
      language: meeting.language,
      durationSec: meeting.durationSec,
      provider: this.name,
    };
  }
}
