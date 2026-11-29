import "server-only";
import { z } from "zod";
import { buildContextBlock, buildJsonModeRules, buildUserMessage } from "@/lib/prompts/evaluation";
import { submitEvaluationInputSchema, validateEvaluationOutput } from "@/lib/schemas/evaluation";
import { fetchWithRetry } from "../stt/http";
import {
  EvaluationError,
  type EvaluationInput,
  type EvaluationProvider,
  type EvaluationResult,
} from "./types";

export const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta";
export const GEMINI_MAX_VALIDATION_RETRIES = 2;

const responseSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z
          .object({ parts: z.array(z.object({ text: z.string().optional() })).default([]) })
          .optional(),
        finishReason: z.string().optional(),
      }),
    )
    .default([]),
  promptFeedback: z.object({ blockReason: z.string().optional() }).optional(),
  modelVersion: z.string().optional(),
});

type Turn = { role: "user" | "model"; parts: Array<{ text: string }> };

/** Extracts the JSON object even if the model wrapped it in a ```json fence. */
export function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = (fenced ? fenced[1] : text).trim();
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("no JSON object in response");
  return JSON.parse(body.slice(start, end + 1));
}

/**
 * Google Gemini evaluation provider (ADR-021): same prompt rules and output contract as
 * the Claude provider, using JSON mode instead of tool use. Output is validated with zod
 * and retried up to 2 times with the validation error (AI-07).
 */
export class GeminiEvaluationProvider implements EvaluationProvider {
  readonly name = "gemini";

  constructor(
    private readonly apiKey: string,
    private readonly model: string,
    private readonly fetchImpl: typeof fetch = fetch,
    private readonly sleep?: (ms: number) => Promise<void>,
  ) {}

  async evaluate(input: EvaluationInput): Promise<EvaluationResult> {
    if (!input.students.length) throw new EvaluationError("No evaluable students", "no_students");
    const labels = input.students.map((s) => s.label);
    const system = `${buildJsonModeRules(submitEvaluationInputSchema)}\n\n${buildContextBlock(input)}`;
    const contents: Turn[] = [{ role: "user", parts: [{ text: buildUserMessage(input) }] }];
    let lastError = "";

    for (let attempt = 0; attempt <= GEMINI_MAX_VALIDATION_RETRIES; attempt++) {
      const res = await fetchWithRetry(
        () =>
          this.fetchImpl(
            `${GEMINI_BASE_URL}/models/${encodeURIComponent(this.model)}:generateContent`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json", "x-goog-api-key": this.apiKey },
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: system }] },
                contents,
                generationConfig: {
                  responseMimeType: "application/json",
                  temperature: 0.2,
                  maxOutputTokens: 16000,
                },
              }),
            },
          ),
        { sleep: this.sleep },
      ).catch((e: unknown) => {
        throw new EvaluationError(`Gemini network error: ${String(e)}`, "provider_error");
      });
      if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new EvaluationError(`Gemini ${res.status}: ${body.slice(0, 300)}`, "provider_error");
      }
      const parsed = responseSchema.safeParse(await res.json());
      if (!parsed.success)
        throw new EvaluationError("Gemini: unexpected response shape", "provider_error");
      const data = parsed.data;
      const candidate = data.candidates[0];
      if (
        data.promptFeedback?.blockReason ||
        candidate?.finishReason === "SAFETY" ||
        candidate?.finishReason === "PROHIBITED_CONTENT"
      ) {
        throw new EvaluationError(
          `Gemini blocked (${data.promptFeedback?.blockReason ?? candidate?.finishReason})`,
          "refusal",
        );
      }
      const text = (candidate?.content?.parts ?? []).map((p) => p.text ?? "").join("");

      let raw: unknown;
      try {
        raw = extractJson(text);
      } catch (e) {
        lastError = `invalid JSON: ${String(e)}`;
      }
      if (raw !== undefined) {
        const check = validateEvaluationOutput(raw, labels);
        if (check.ok) return { output: check.data, model: data.modelVersion ?? this.model, raw };
        lastError = check.error;
      }
      contents.push({ role: "model", parts: [{ text: text || "(boş yanıt)" }] });
      contents.push({
        role: "user",
        parts: [
          {
            text: `Çıktı şema doğrulamasından geçmedi: ${lastError}. Lütfen düzeltip yalnızca geçerli JSON nesnesini ver. Beklenen öğrenciler: ${labels.join(", ")}.`,
          },
        ],
      });
    }
    throw new EvaluationError(
      `Invalid evaluation output after retries: ${lastError}`,
      "invalid_output",
    );
  }
}
