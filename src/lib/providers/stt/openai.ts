import { z } from "zod";
import { t } from "@/lib/i18n/tr";
import { fetchWithRetry } from "./http";
import {
  byteLength,
  SttError,
  toBlob,
  type SttInput,
  type SttProvider,
  type SttResult,
} from "./types";

const verboseJsonSchema = z.object({
  language: z.string().optional(),
  duration: z.number().optional(),
  segments: z.array(z.object({ start: z.number(), end: z.number(), text: z.string() })).default([]),
});

export const OPENAI_TRANSCRIPTIONS_URL = "https://api.openai.com/v1/audio/transcriptions";

/** OpenAI Whisper (SPEC §9.2): verbose_json with segment timestamps, language=tr. */
export class OpenAiSttProvider implements SttProvider {
  readonly name = "openai";

  constructor(
    private readonly apiKey: string,
    private readonly model: string,
    private readonly maxAudioMb: number,
    private readonly fetchImpl: typeof fetch = fetch,
    private readonly sleep?: (ms: number) => Promise<void>,
  ) {}

  async transcribe(input: SttInput): Promise<SttResult> {
    if (byteLength(input.audio) > this.maxAudioMb * 1024 * 1024) {
      throw new SttError(t.sessions.fileTooLarge(this.maxAudioMb), "file_too_large");
    }
    const send = () => {
      const form = new FormData();
      form.append("file", toBlob(input.audio), input.filename);
      form.append("model", this.model);
      form.append("language", input.language);
      form.append("response_format", "verbose_json");
      form.append("timestamp_granularities[]", "segment");
      if (input.prompt) form.append("prompt", input.prompt);
      return this.fetchImpl(OPENAI_TRANSCRIPTIONS_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${this.apiKey}` },
        body: form,
      });
    };

    const res = await fetchWithRetry(send, { sleep: this.sleep });
    if (res.status === 413)
      throw new SttError(t.sessions.fileTooLarge(this.maxAudioMb), "file_too_large");
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new SttError(`OpenAI STT ${res.status}: ${body.slice(0, 300)}`, "provider_error");
    }
    const parsed = verboseJsonSchema.safeParse(await res.json());
    if (!parsed.success)
      throw new SttError("OpenAI STT: unexpected response shape", "invalid_response");
    const segments = parsed.data.segments;
    return {
      segments: segments.map((s) => ({ start: s.start, end: s.end, text: s.text.trim() })),
      language: parsed.data.language ?? input.language,
      durationSec: parsed.data.duration ?? segments.at(-1)?.end ?? 0,
      provider: this.name,
    };
  }
}
