import "server-only";
import { getServerEnv } from "@/lib/config/env";
import { AnthropicEvaluationProvider } from "./anthropic";
import { GeminiEvaluationProvider } from "./gemini";
import { MockEvaluationProvider } from "./mock";
import type { EvaluationProvider } from "./types";

export function getEvaluationProvider(): EvaluationProvider {
  const env = getServerEnv();
  if (env.MOCK_AI) return new MockEvaluationProvider();
  if (env.AI_PROVIDER === "gemini") {
    if (!env.GEMINI_API_KEY) return new MockEvaluationProvider();
    return new GeminiEvaluationProvider(env.GEMINI_API_KEY, env.GEMINI_MODEL);
  }
  if (!env.ANTHROPIC_API_KEY) return new MockEvaluationProvider();
  return AnthropicEvaluationProvider.fromApiKey(env.ANTHROPIC_API_KEY, env.ANTHROPIC_MODEL);
}

export * from "./types";
