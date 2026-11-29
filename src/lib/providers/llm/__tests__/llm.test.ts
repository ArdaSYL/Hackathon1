import { describe, expect, it, vi } from "vitest";
import type Anthropic from "@anthropic-ai/sdk";
import fixture from "../../../../../fixtures/ai/group_evaluation.json";
import { AnthropicEvaluationProvider, MAX_VALIDATION_RETRIES } from "../anthropic";
import { MockEvaluationProvider } from "../mock";
import { EvaluationError } from "../types";

const input = {
  topicTitle: "Kuvvet ve Enerji",
  gradeLevel: 7,
  keyConcepts: ["kütle"],
  memberCount: 4,
  durationSec: 600,
  transcript: "[00:01] Merhaba arkadaşlar, bugün kuvveti anlatacağız.",
};

function message(
  content: unknown[],
  stop: string = "tool_use",
): Anthropic.Beta.Messages.BetaMessage {
  return {
    id: "m",
    model: "claude-sonnet-5-5",
    content,
    stop_reason: stop,
    stop_details: null,
  } as never;
}
const toolUse = (inputValue: unknown) => ({
  type: "tool_use",
  id: "tu1",
  name: "submit_evaluation",
  input: inputValue,
});

describe("AnthropicEvaluationProvider (group, ADR-022)", () => {
  it("returns validated output and sends the expected request shape", async () => {
    const create = vi.fn().mockResolvedValue(message([toolUse(fixture)]));
    const r = await new AnthropicEvaluationProvider("claude-sonnet-5-5", create).evaluate(input);
    expect(r.output.scores.collaboration).toBe(8);
    const params = create.mock.calls[0][0];
    expect(params.tool_choice).toEqual({ type: "auto" });
    expect(params.tools[0].strict).toBe(true);
    expect(params).not.toHaveProperty("temperature");
    expect(params.system[0].cache_control).toEqual({ type: "ephemeral" });
    expect(params.messages[0].content).toContain("<transcript>");
    expect(params.messages[0].content).toContain("Grup üye sayısı: 4");
  });

  it("retries with the validation error, then succeeds", async () => {
    const { summary: _drop, ...bad } = fixture;
    void _drop;
    const create = vi
      .fn()
      .mockResolvedValueOnce(message([toolUse(bad)]))
      .mockResolvedValueOnce(message([{ type: "text", text: "hmm" }], "end_turn"))
      .mockResolvedValueOnce(message([toolUse(fixture)]));
    const r = await new AnthropicEvaluationProvider("m", create).evaluate(input);
    expect(r.output.summary).toBe(fixture.summary);
    expect(create).toHaveBeenCalledTimes(3);
    const sent = JSON.stringify(create.mock.calls[1][0].messages);
    expect(sent).toMatch(/summary/);
    expect(sent).toMatch(/"is_error":true/);
  });

  it("gives up after 2 retries", async () => {
    const create = vi.fn().mockResolvedValue(message([toolUse({ nope: true })]));
    await expect(
      new AnthropicEvaluationProvider("m", create).evaluate(input),
    ).rejects.toMatchObject({
      code: "invalid_output",
    });
    expect(create).toHaveBeenCalledTimes(MAX_VALIDATION_RETRIES + 1);
  });

  it("surfaces refusals", async () => {
    const create = vi.fn().mockResolvedValue(message([], "refusal"));
    await expect(
      new AnthropicEvaluationProvider("m", create).evaluate(input),
    ).rejects.toBeInstanceOf(EvaluationError);
  });

  it("rejects ranges zod enforces (score 11)", async () => {
    const broken = structuredClone(fixture);
    broken.scores.clarity = 11;
    const create = vi
      .fn()
      .mockResolvedValueOnce(message([toolUse(broken)]))
      .mockResolvedValueOnce(message([toolUse(fixture)]));
    await new AnthropicEvaluationProvider("m", create).evaluate(input);
    expect(create).toHaveBeenCalledTimes(2);
  });

  it("refuses an empty transcript without calling the model", async () => {
    const create = vi.fn();
    await expect(
      new AnthropicEvaluationProvider("m", create).evaluate({ ...input, transcript: " " }),
    ).rejects.toMatchObject({ code: "empty_transcript" });
    expect(create).not.toHaveBeenCalled();
  });
});

describe("MockEvaluationProvider", () => {
  it("returns the group fixture", async () => {
    const r = await new MockEvaluationProvider().evaluate(input);
    expect(r.output.scores).toEqual(fixture.scores);
    expect(r.model).toBe("mock");
  });
});
