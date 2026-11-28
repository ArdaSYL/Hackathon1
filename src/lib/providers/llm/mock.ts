import fixture from "../../../../fixtures/ai/evaluation.json";
import { evaluationOutputSchema, type EvaluationOutput } from "@/lib/schemas/evaluation";
import {
  EvaluationError,
  type EvaluationInput,
  type EvaluationProvider,
  type EvaluationResult,
} from "./types";

/**
 * MOCK_AI=true (H-07). Returns fixtures/ai/evaluation.json, filtered to the labels that were
 * requested. Labels without a fixture entry get a neutral placeholder evaluation.
 */
export class MockEvaluationProvider implements EvaluationProvider {
  readonly name = "mock";

  async evaluate(input: EvaluationInput): Promise<EvaluationResult> {
    if (!input.students.length) throw new EvaluationError("No evaluable students", "no_students");
    const base = evaluationOutputSchema.parse(fixture);
    const byLabel = new Map(base.students.map((s) => [s.student_label, s]));
    const output: EvaluationOutput = {
      students: input.students.map(
        (s) =>
          byLabel.get(s.label) ?? {
            student_label: s.label,
            scores: { concept_accuracy: 6, coverage: 5, clarity: 6, participation: 5 },
            score_rationale: "Mock değerlendirme: bu öğrenci için hazır fixture yok.",
            misconceptions: [],
            missing_concepts: [],
            strengths: [],
            summary: "Mock modda üretilmiş örnek değerlendirme.",
          },
      ),
      group_level: base.group_level,
    };
    return { output, model: "mock", raw: output };
  }
}
