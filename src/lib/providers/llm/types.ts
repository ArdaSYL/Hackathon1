import type { GroupEvaluationOutput } from "@/lib/schemas/evaluation";
import type { PromptInput } from "@/lib/prompts/evaluation";

/** SPEC §10.1 / ADR-022 — topic context and the masked transcript of one meeting. */
export type EvaluationInput = PromptInput;

export interface EvaluationResult {
  output: GroupEvaluationOutput;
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
    readonly code: "invalid_output" | "refusal" | "provider_error" | "empty_transcript",
  ) {
    super(message);
    this.name = "EvaluationError";
  }
}
