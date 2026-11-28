import "server-only";
import { getServerEnv } from "@/lib/config/env";
import { AnthropicEvaluationProvider } from "./anthropic";
import { MockEvaluationProvider } from "./mock";
import type { EvaluationProvider } from "./types";

export function getEvaluationProvider(): EvaluationProvider {
  const env = getServerEnv();
  if (env.MOCK_AI || !env.ANTHROPIC_API_KEY) return new MockEvaluationProvider();
  return AnthropicEvaluationProvider.fromApiKey(env.ANTHROPIC_API_KEY, env.ANTHROPIC_MODEL);
}

export * from "./types";
