import "server-only";
import { getServerEnv } from "@/lib/config/env";
import { AnthropicEvaluationProvider } from "./anthropic";
import { GeminiEvaluationProvider } from "./gemini";
import { MockEvaluationProvider } from "./mock";
import type { EvaluationProvider } from "./types";

/** MOCK_AI=true always wins; otherwise AI_PROVIDER selects Claude (default) or Gemini. */
export function getEvaluationProvider(): EvaluationProvider {
  const env = getServerEnv();
  if (env.MOCK_AI) return new MockEvaluationProvider();
  if (env.AI_PROVIDER === "gemini" && env.GEMINI_API_KEY) {
    return new GeminiEvaluationProvider(env.GEMINI_API_KEY, env.GEMINI_MODEL);
  }
  if (env.ANTHROPIC_API_KEY)
    return AnthropicEvaluationProvider.fromApiKey(env.ANTHROPIC_API_KEY, env.ANTHROPIC_MODEL);
  return new MockEvaluationProvider();
}

export * from "./types";
