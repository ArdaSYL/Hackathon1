import "server-only";
import { z } from "zod";
import { buildContextBlock, buildUserMessage, EVALUATION_RULES } from "@/lib/prompts/evaluation";
import {
  submitEvaluationInputSchema,
  validateGroupEvaluationOutput,
} from "@/lib/schemas/evaluation";
import {
  EvaluationError,
  type EvaluationInput,
  type EvaluationProvider,
  type EvaluationResult,
} from "./types";

export const GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions";
export const GEMINI_API_REVISION = "2026-05-20";
export const GEMINI_MAX_VALIDATION_RETRIES = 2;

/** Only the fields we read from an Interaction (Gemini Interactions API). */
const interactionSchema = z.object({
  model: z.string().optional(),
  status: z.string(),
  steps: z
    .array(
      z.object({
        type: z.string(),
        content: z.array(z.object({ type: z.string(), text: z.string().optional() })).optional(),
      }),
    )
    .optional(),
  errors: z.array(z.object({ code: z.string().optional(), message: z.string() })).optional(),
});

/** Text of the model's output steps (the JSON answer). */
export function interactionText(raw: unknown): { text: string; status: string; model?: string } {
  const parsed = interactionSchema.safeParse(raw);
  if (!parsed.success) throw new EvaluationError("Gemini: unexpected response", "provider_error");
  const text = (parsed.data.steps ?? [])
    .filter((s) => s.type === "model_output")
    .flatMap((s) => s.content ?? [])
    .filter((c) => c.type === "text" && c.text)
    .map((c) => c.text)
    .join("");
  return { text, status: parsed.data.status, model: parsed.data.model };
}

/** Parses the JSON answer; tolerates a ```json fence around it. */
export function parseJsonAnswer(text: string): unknown {
  const t = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  return JSON.parse(t);
}

/**
 * ADR-027 — group evaluation with Google Gemini (free tier in Google AI Studio), via the
 * Interactions API with JSON-schema output. Same prompt, schema, zod validation and corrective
 * retries as the Anthropic provider.
 */
export class GeminiEvaluationProvider implements EvaluationProvider {
  readonly name = "gemini";

  constructor(
    private readonly apiKey: string,
    private readonly model: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  private async call(input: string, systemInstruction: string): Promise<unknown> {
    let res: Response;
    try {
      res = await this.fetchImpl(GEMINI_ENDPOINT, {
        method: "POST",
        headers: {
          "x-goog-api-key": this.apiKey,
          "Content-Type": "application/json",
          "Api-Revision": GEMINI_API_REVISION,
        },
        body: JSON.stringify({
          model: this.model,
          system_instruction: systemInstruction,
          input,
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: submitEvaluationInputSchema,
          },
        }),
      });
    } catch (e) {
      throw new EvaluationError(`Gemini: network error (${String(e)})`, "provider_error");
    }
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      const hint = res.status === 429 ? " (free-tier rate limit; wait and retry)" : "";
      throw new EvaluationError(
        `Gemini ${res.status}${hint}: ${body.slice(0, 300)}`,
        "provider_error",
      );
    }
    return res.json();
  }

  async evaluate(input: EvaluationInput): Promise<EvaluationResult> {
    if (!input.transcript.trim()) throw new EvaluationError("Empty transcript", "empty_transcript");
    const system = `${EVALUATION_RULES}\n\n${buildContextBlock(input)}\n\nYanıtını yalnızca verilen JSON şemasına uyan tek bir JSON nesnesi olarak ver.`;
    const message = buildUserMessage(input);
    let correction = "";
    let lastError = "";

    for (let attempt = 0; attempt <= GEMINI_MAX_VALIDATION_RETRIES; attempt++) {
      const raw = await this.call(message + correction, system);
      const { text, status, model } = interactionText(raw);
      if (status !== "completed" || !text) {
        lastError = `status ${status}${text ? "" : ", no text"}`;
        if (status === "failed" || status === "cancelled")
          throw new EvaluationError(`Gemini: ${lastError}`, "refusal");
      } else {
        let json: unknown;
        try {
          json = parseJsonAnswer(text);
        } catch {
          lastError = "answer is not valid JSON";
          json = undefined;
        }
        if (json !== undefined) {
          const check = validateGroupEvaluationOutput(json);
          if (check.ok) return { output: check.data, model: model ?? this.model, raw: json };
          lastError = check.error;
        }
      }
      correction = `\n\nÖNCEKİ YANITIN GEÇERSİZDİ: ${lastError}. Lütfen şemaya tam uyan tek bir JSON nesnesi döndür.`;
    }
    throw new EvaluationError(
      `Invalid Gemini output after retries: ${lastError}`,
      "invalid_output",
    );
  }
}
