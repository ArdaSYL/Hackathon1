import "server-only";
import { getServerEnv } from "@/lib/config/env";
import { FasterWhisperSttProvider } from "./fasterWhisper";
import { MockSttProvider } from "./mock";
import { OpenAiSttProvider } from "./openai";
import type { SttProvider } from "./types";

/** SPEC §9.1 — MOCK_STT=true always wins. */
export function getSttProvider(): SttProvider {
  const env = getServerEnv();
  if (env.MOCK_STT || env.STT_PROVIDER === "mock") return new MockSttProvider();
  if (env.STT_PROVIDER === "faster-whisper") {
    return new FasterWhisperSttProvider(env.FASTER_WHISPER_URL ?? "", env.FASTER_WHISPER_API_KEY);
  }
  return new OpenAiSttProvider(env.OPENAI_API_KEY ?? "", env.OPENAI_STT_MODEL, env.MAX_AUDIO_MB);
}

export * from "./types";
