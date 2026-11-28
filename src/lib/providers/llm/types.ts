import type { EvaluationOutput } from "@/lib/schemas/evaluation";
import type { PromptInput } from "@/lib/prompts/evaluation";

/** SPEC §10.1 — only evaluable students, masked labels and masked transcript. */
export type EvaluationInput = PromptInput;

export interface EvaluationResult {
  output: EvaluationOutput;
  /** Model that actually served the result (or "mock"). */
  model: string;
  raw: unknown;
}

export interface EvaluationProvider {
  readonly name: string;
  evaluate(input: EvaluationInput): Promise<EvaluationResult>;
}

export class EvaluationError extends Error {
  constructor(
    message: string,
    readonly code: "invalid_output" | "refusal" | "provider_error" | "no_students",
  ) {
    super(message);
    this.name = "EvaluationError";
  }
}
