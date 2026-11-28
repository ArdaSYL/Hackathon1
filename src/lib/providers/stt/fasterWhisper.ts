import { z } from "zod";
import { fetchWithRetry } from "./http";
import { SttError, toBlob, type SttInput, type SttProvider, type SttResult } from "./types";

const responseSchema = z.object({
  segments: z.array(z.object({ start: z.number(), end: z.number(), text: z.string() })),
  language: z.string().optional(),
  duration: z.number().optional(),
});

/** Self-hosted faster-whisper service (services/stt, SPEC §9.3). */
export class FasterWhisperSttProvider implements SttProvider {
  readonly name = "faster-whisper";

  constructor(
    private readonly baseUrl: string,
    private readonly apiKey: string | undefined,
    private readonly fetchImpl: typeof fetch = fetch,
    private readonly sleep?: (ms: number) => Promise<void>,
  ) {}

  async transcribe(input: SttInput): Promise<SttResult> {
    const url = `${this.baseUrl.replace(/\/+$/, "")}/transcribe`;
    const send = () => {
      const form = new FormData();
      form.append("file", toBlob(input.audio), input.filename);
      form.append("language", input.language);
      if (input.prompt) form.append("initial_prompt", input.prompt);
      return this.fetchImpl(url, {
        method: "POST",
        headers: this.apiKey ? { "X-API-Key": this.apiKey } : {},
        body: form,
      });
    };
    const res = await fetchWithRetry(send, { sleep: this.sleep });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new SttError(`faster-whisper ${res.status}: ${body.slice(0, 300)}`, "provider_error");
    }
    const parsed = responseSchema.safeParse(await res.json());
    if (!parsed.success)
      throw new SttError("faster-whisper: unexpected response shape", "invalid_response");
    return {
      segments: parsed.data.segments.map((s) => ({ ...s, text: s.text.trim() })),
      language: parsed.data.language ?? input.language,
      durationSec: parsed.data.duration ?? parsed.data.segments.at(-1)?.end ?? 0,
      provider: this.name,
    };
  }
}
