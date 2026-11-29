import fixture from "../../../../fixtures/ai/group_evaluation.json";
import { groupEvaluationOutputSchema } from "@/lib/schemas/evaluation";
import {
  EvaluationError,
  type EvaluationInput,
  type EvaluationProvider,
  type EvaluationResult,
} from "./types";

/** MOCK_AI=true (H-07). Returns fixtures/ai/group_evaluation.json for any meeting. */
export class MockEvaluationProvider implements EvaluationProvider {
  readonly name = "mock";

  async evaluate(input: EvaluationInput): Promise<EvaluationResult> {
    if (!input.transcript.trim()) throw new EvaluationError("Empty transcript", "empty_transcript");
    const output = groupEvaluationOutputSchema.parse(fixture);
    return { output, model: "mock", raw: output };
  }
}
