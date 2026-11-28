import { z } from "zod";

/** LLM output contract (docs/SPEC.md §10.2). Validated after every model call (AI-07). */
const score = z.number().int().min(0).max(10);

export const misconceptionSchema = z.object({
  quote: z.string().min(1),
  timestamp: z.string().regex(/^\d{1,3}:\d{2}$/, "mm:ss"),
  explanation: z.string().min(1),
  correct_concept: z.string().min(1),
  severity: z.enum(["low", "medium", "high"]),
});

export const studentEvaluationSchema = z.object({
  student_label: z.string().regex(/^Öğrenci_\d+$/),
  scores: z.object({
    concept_accuracy: score,
    coverage: score,
    clarity: score,
    participation: score,
  }),
  score_rationale: z.string().min(1),
  misconceptions: z.array(misconceptionSchema),
  missing_concepts: z.array(z.object({ concept: z.string().min(1), note: z.string() })),
  strengths: z.array(z.string()).max(3),
  summary: z.string().min(1),
});

export const evaluationOutputSchema = z.object({
  students: z.array(studentEvaluationSchema),
  group_level: z.object({
    common_misconceptions: z.array(z.string()),
    uncovered_key_concepts: z.array(z.string()),
    discussion_quality_note: z.string(),
  }),
});

export type EvaluationOutput = z.infer<typeof evaluationOutputSchema>;
export type StudentEvaluationOutput = z.infer<typeof studentEvaluationSchema>;

/**
 * Validates the shape AND that every requested label is present exactly once and no
 * unknown labels were invented.
 */
export function validateEvaluationOutput(
  raw: unknown,
  expectedLabels: readonly string[],
): { ok: true; data: EvaluationOutput } | { ok: false; error: string } {
  const parsed = evaluationOutputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
    };
  }
  const labels = parsed.data.students.map((s) => s.student_label);
  const missing = expectedLabels.filter((l) => !labels.includes(l));
  const unknown = labels.filter((l) => !expectedLabels.includes(l));
  const dupes = labels.filter((l, i) => labels.indexOf(l) !== i);
  const problems = [
    missing.length ? `missing students: ${missing.join(", ")}` : "",
    unknown.length ? `unknown students: ${unknown.join(", ")}` : "",
    dupes.length ? `duplicate students: ${dupes.join(", ")}` : "",
  ].filter(Boolean);
  return problems.length
    ? { ok: false, error: problems.join("; ") }
    : { ok: true, data: parsed.data };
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
  required: ["students", "group_level"],
  properties: {
    students: {
      type: "array",
      description: "İstatistiklerde listelenen her öğrenci için bir kayıt.",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "student_label",
          "scores",
          "score_rationale",
          "misconceptions",
          "missing_concepts",
          "strengths",
          "summary",
        ],
        properties: {
          student_label: str("Öğrenci etiketi, ör. Öğrenci_2"),
          scores: {
            type: "object",
            additionalProperties: false,
            required: ["concept_accuracy", "coverage", "clarity", "participation"],
            properties: {
              concept_accuracy: rubric("Kavram doğruluğu"),
              coverage: rubric("Kapsam"),
              clarity: rubric("Açıklık"),
              participation: rubric("Katılım"),
            },
          },
          score_rationale: str("1-3 cümle, puanların gerekçesi"),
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
          strengths: { type: "array", description: "0-3 madde", items: { type: "string" } },
          summary: str("Öğretmene 2-3 cümlelik özet"),
        },
      },
    },
    group_level: {
      type: "object",
      additionalProperties: false,
      required: ["common_misconceptions", "uncovered_key_concepts", "discussion_quality_note"],
      properties: {
        common_misconceptions: { type: "array", items: { type: "string" } },
        uncovered_key_concepts: { type: "array", items: { type: "string" } },
        discussion_quality_note: { type: "string" },
      },
    },
  },
} as const;
