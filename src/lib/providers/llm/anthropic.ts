import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { buildContextBlock, buildUserMessage, EVALUATION_RULES } from "@/lib/prompts/evaluation";
import { submitEvaluationInputSchema, validateEvaluationOutput } from "@/lib/schemas/evaluation";
import {
  EvaluationError,
  type EvaluationInput,
  type EvaluationProvider,
  type EvaluationResult,
} from "./types";

export const SUBMIT_TOOL_NAME = "submit_evaluation";
export const MAX_VALIDATION_RETRIES = 2;

type CreateParams = Anthropic.Beta.Messages.MessageCreateParamsNonStreaming;
type CreateFn = (params: CreateParams) => Promise<Anthropic.Beta.Messages.BetaMessage>;

const submitTool: Anthropic.Beta.Messages.BetaTool = {
  name: SUBMIT_TOOL_NAME,
  description:
    "Her öğrenci için rubrik puanlarını, kavram yanılgılarını (birebir alıntı + zaman), eksik kavramları ve grup düzeyi içgörüleri gönderir. Yanıtı vermenin tek yolu budur.",
  input_schema:
    submitEvaluationInputSchema as unknown as Anthropic.Beta.Messages.BetaTool.InputSchema,
  strict: true,
};

/**
 * Claude evaluation (SPEC §10.3), adapted to the current Sonnet API (ADR-015):
 * - `tool_choice: auto` + `strict: true` + prompt instruction (forced tool choice is rejected),
 * - no `temperature` (non-default sampling values are rejected),
 * - server-side refusal fallback (`fallbacks: "default"`),
 * - zod validation with up to 2 corrective retries (AI-07),
 * - the stable rules block is marked for prompt caching.
 */
export class AnthropicEvaluationProvider implements EvaluationProvider {
  readonly name = "anthropic";

  constructor(
    private readonly model: string,
    private readonly create: CreateFn,
  ) {}

  static fromApiKey(apiKey: string, model: string) {
    const client = new Anthropic({ apiKey });
    return new AnthropicEvaluationProvider(model, (params) => client.beta.messages.create(params));
  }

  async evaluate(input: EvaluationInput): Promise<EvaluationResult> {
    if (!input.students.length) throw new EvaluationError("No evaluable students", "no_students");
    const labels = input.students.map((s) => s.label);
    const messages: Anthropic.Beta.Messages.BetaMessageParam[] = [
      { role: "user", content: buildUserMessage(input) },
    ];
    let lastError = "";

    for (let attempt = 0; attempt <= MAX_VALIDATION_RETRIES; attempt++) {
      let response: Anthropic.Beta.Messages.BetaMessage;
      try {
        response = await this.create({
          model: this.model,
          max_tokens: 16000,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          output_config: { effort: "medium" },
          system: [
            { type: "text", text: EVALUATION_RULES, cache_control: { type: "ephemeral" } },
            { type: "text", text: buildContextBlock(input) },
          ],
          tools: [submitTool],
          tool_choice: { type: "auto" },
          messages,
        });
      } catch (e) {
        const msg = e instanceof Anthropic.APIError ? `API ${e.status}: ${e.message}` : String(e);
        throw new EvaluationError(msg, "provider_error");
      }

      if (response.stop_reason === "refusal") {
        throw new EvaluationError(
          `Model declined (${response.stop_details?.category ?? "unknown"})`,
          "refusal",
        );
      }

      const toolUse = response.content.find(
        (b): b is Anthropic.Beta.Messages.BetaToolUseBlock =>
          b.type === "tool_use" && b.name === SUBMIT_TOOL_NAME,
      );
      if (!toolUse) {
        lastError = `The model did not call ${SUBMIT_TOOL_NAME} (stop_reason: ${response.stop_reason}).`;
        messages.push({ role: "assistant", content: response.content });
        messages.push({
          role: "user",
          content: `Yanıtını yalnızca ${SUBMIT_TOOL_NAME} aracını çağırarak ver.`,
        });
        continue;
      }

      const check = validateEvaluationOutput(toolUse.input, labels);
      if (check.ok) return { output: check.data, model: response.model, raw: toolUse.input };

      lastError = check.error;
      messages.push({ role: "assistant", content: response.content });
      messages.push({
        role: "user",
        content: [
          {
            type: "tool_result",
            tool_use_id: toolUse.id,
            is_error: true,
            content: `Çıktı şema doğrulamasından geçmedi: ${check.error}. Lütfen düzeltip ${SUBMIT_TOOL_NAME} aracını tekrar çağır. Beklenen öğrenciler: ${labels.join(", ")}.`,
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
