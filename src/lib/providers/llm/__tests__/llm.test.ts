import { describe, expect, it, vi } from "vitest";
import type Anthropic from "@anthropic-ai/sdk";
import fixture from "../../../../../fixtures/ai/evaluation.json";
import { AnthropicEvaluationProvider, MAX_VALIDATION_RETRIES } from "../anthropic";
import { MockEvaluationProvider } from "../mock";
import { EvaluationError } from "../types";

const input = {
  topicTitle: "Kuvvet ve Enerji",
  gradeLevel: 7,
  keyConcepts: ["kütle"],
  students: [
    { label: "Öğrenci_1", speakingSeconds: 100, sharePercent: 60, wordCount: 200 },
    { label: "Öğrenci_2", speakingSeconds: 60, sharePercent: 40, wordCount: 100 },
  ],
  transcript: "[00:01] Öğrenci_1: Merhaba",
};

const twoStudents = { ...fixture, students: fixture.students.slice(0, 2) };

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

describe("AnthropicEvaluationProvider", () => {
  it("returns validated output and sends the expected request shape", async () => {
    const create = vi.fn().mockResolvedValue(message([toolUse(twoStudents)]));
    const r = await new AnthropicEvaluationProvider("claude-sonnet-5-5", create).evaluate(input);
    expect(r.output.students).toHaveLength(2);
    const params = create.mock.calls[0][0];
    expect(params.tool_choice).toEqual({ type: "auto" });
    expect(params.tools[0].strict).toBe(true);
    expect(params).not.toHaveProperty("temperature");
    expect(params.system[0].cache_control).toEqual({ type: "ephemeral" });
    expect(params.messages[0].content).toContain("<transcript>");
  });

  it("retries with the validation error, then succeeds", async () => {
    const bad = { ...twoStudents, students: [twoStudents.students[0]] };
    const create = vi
      .fn()
      .mockResolvedValueOnce(message([toolUse(bad)]))
      .mockResolvedValueOnce(message([{ type: "text", text: "hmm" }], "end_turn"))
      .mockResolvedValueOnce(message([toolUse(twoStudents)]));
    const r = await new AnthropicEvaluationProvider("m", create).evaluate(input);
    expect(r.output.students).toHaveLength(2);
    expect(create).toHaveBeenCalledTimes(3);
    const sent = JSON.stringify(create.mock.calls[1][0].messages);
    expect(sent).toMatch(/missing students: Öğrenci_2/);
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
    const broken = structuredClone(twoStudents);
    broken.students[0].scores.clarity = 11;
    const create = vi
      .fn()
      .mockResolvedValueOnce(message([toolUse(broken)]))
      .mockResolvedValueOnce(message([toolUse(twoStudents)]));
    await new AnthropicEvaluationProvider("m", create).evaluate(input);
    expect(create).toHaveBeenCalledTimes(2);
  });
});

describe("MockEvaluationProvider", () => {
  it("returns exactly the requested labels", async () => {
    const r = await new MockEvaluationProvider().evaluate({
      ...input,
      students: [
        input.students[1],
        { label: "Öğrenci_9", speakingSeconds: 40, sharePercent: 5, wordCount: 50 },
      ],
    });
    expect(r.output.students.map((s) => s.student_label)).toEqual(["Öğrenci_2", "Öğrenci_9"]);
    expect(r.model).toBe("mock");
  });
});
