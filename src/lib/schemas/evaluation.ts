import { z } from "zod";

/**
 * LLM output contract for a whole meeting (docs/SPEC.md §10.2, ADR-022). Validated after every
 * model call (AI-07). One object per meeting; there are no per-student records.
 */
const score = z.number().int().min(0).max(10);

export const misconceptionSchema = z.object({
  quote: z.string().min(1),
  timestamp: z.string().regex(/^\d{1,3}:\d{2}$/, "mm:ss"),
  explanation: z.string().min(1),
  correct_concept: z.string().min(1),
  severity: z.enum(["low", "medium", "high"]),
});

export const groupEvaluationOutputSchema = z.object({
  scores: z.object({
    concept_accuracy: score,
    coverage: score,
    clarity: score,
    collaboration: score,
  }),
  score_rationale: z.string().min(1),
  misconceptions: z.array(misconceptionSchema),
  missing_concepts: z.array(z.object({ concept: z.string().min(1), note: z.string() })),
  strengths: z.array(z.string()).max(5),
  summary: z.string().min(1),
  discussion_quality_note: z.string(),
});

export type GroupEvaluationOutput = z.infer<typeof groupEvaluationOutputSchema>;

export function validateGroupEvaluationOutput(
  raw: unknown,
): { ok: true; data: GroupEvaluationOutput } | { ok: false; error: string } {
  const parsed = groupEvaluationOutputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
    };
  }
  return { ok: true, data: parsed.data };
}

/**
 * JSON Schema for the `submit_evaluation` tool (strict tool use). Numeric bounds are
 * stated in descriptions and enforced by zod afterwards, because strict schemas do not
 * accept every JSON-Schema keyword.
 */
const str = (description: string) => ({ type: "string", description });
const rubric = (description: string) => ({
  type: "integer",
  description: `${description} (0-10 tam sayı)`,
});

export const submitEvaluationInputSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "scores",
    "score_rationale",
    "misconceptions",
    "missing_concepts",
    "strengths",
    "summary",
    "discussion_quality_note",
  ],
  properties: {
    scores: {
      type: "object",
      additionalProperties: false,
      required: ["concept_accuracy", "coverage", "clarity", "collaboration"],
      properties: {
        concept_accuracy: rubric("Kavram doğruluğu"),
        coverage: rubric("Kapsam"),
        clarity: rubric("Açıklık"),
        collaboration: rubric("İşbirliği ve etkileşim"),
      },
    },
    score_rationale: str("2-4 cümle, puanların gerekçesi"),
    misconceptions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["quote", "timestamp", "explanation", "correct_concept", "severity"],
        properties: {
          quote: str("Transkriptten BİREBİR alıntı"),
          timestamp: str("Alıntının transkriptteki zaman damgası, mm:ss"),
          explanation: str("Neden yanlış"),
          correct_concept: str("Doğrusu, 1-2 cümle, sınıf seviyesine uygun"),
          severity: { type: "string", enum: ["low", "medium", "high"] },
        },
      },
    },
    missing_concepts: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["concept", "note"],
        properties: { concept: str("Ana kavram"), note: str("Kısa not") },
      },
    },
    strengths: { type: "array", description: "0-5 madde", items: { type: "string" } },
    summary: str("Öğretmene 2-3 cümlelik özet"),
    discussion_quality_note: str("Tartışmanın akışı ve işbirliği hakkında 1-2 cümle"),
  },
} as const;
