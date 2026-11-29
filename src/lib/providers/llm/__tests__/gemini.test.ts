import { describe, expect, it, vi } from "vitest";
import fixture from "../../../../../fixtures/ai/group_evaluation.json";
import {
  GEMINI_ENDPOINT,
  GEMINI_MAX_VALIDATION_RETRIES,
  GeminiEvaluationProvider,
  interactionText,
  parseJsonAnswer,
} from "../gemini";

const input = {
  topicTitle: "Kuvvet ve Enerji",
  gradeLevel: 7,
  keyConcepts: ["kütle"],
  memberCount: 4,
  durationSec: 600,
  transcript: "[00:01] Merhaba arkadaşlar, bugün kuvveti anlatacağız.",
};

const interaction = (text: string, status = "completed") => ({
  id: "v1_x",
  model: "gemini-test",
  object: "interaction",
  status,
  steps: [
    { type: "thought", content: [] },
    { type: "model_output", content: [{ type: "text", text }] },
  ],
});
const ok = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
  });

describe("GeminiEvaluationProvider (ADR-027)", () => {
  it("sends the expected request and returns validated output", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(ok(interaction(JSON.stringify(fixture))));
    const r = await new GeminiEvaluationProvider("key", "gemini-test", fetchImpl).evaluate(input);
    expect(r.output.scores).toEqual(fixture.scores);
    expect(r.model).toBe("gemini-test");
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe(GEMINI_ENDPOINT);
    expect(init.headers["x-goog-api-key"]).toBe("key");
    expect(init.headers["Api-Revision"]).toBeTruthy();
    const body = JSON.parse(init.body);
    expect(body.model).toBe("gemini-test");
    expect(body.system_instruction).toContain("BAĞLAM");
    expect(body.input).toContain("<transcript>");
    expect(body.response_format.mime_type).toBe("application/json");
    expect(body.response_format.schema.required).toContain("scores");
  });

  it("retries with the validation error, then succeeds", async () => {
    const { summary: _drop, ...bad } = fixture;
    void _drop;
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(ok(interaction(JSON.stringify(bad))))
      .mockResolvedValueOnce(ok(interaction("not json")))
      .mockResolvedValueOnce(ok(interaction("```json\n" + JSON.stringify(fixture) + "\n```")));
    const r = await new GeminiEvaluationProvider("k", "m", fetchImpl).evaluate(input);
    expect(r.output.summary).toBe(fixture.summary);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(JSON.parse(fetchImpl.mock.calls[1][1].body).input).toMatch(/summary/);
  });

  it("gives up after the retries", async () => {
    const fetchImpl = vi.fn().mockImplementation(async () => ok(interaction("{}")));
    await expect(
      new GeminiEvaluationProvider("k", "m", fetchImpl).evaluate(input),
    ).rejects.toMatchObject({ code: "invalid_output" });
    expect(fetchImpl).toHaveBeenCalledTimes(GEMINI_MAX_VALIDATION_RETRIES + 1);
  });

  it("reports HTTP errors such as the free-tier rate limit", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response("RESOURCE_EXHAUSTED", { status: 429 }));
    await expect(
      new GeminiEvaluationProvider("k", "m", fetchImpl).evaluate(input),
    ).rejects.toMatchObject({ code: "provider_error", message: expect.stringMatching(/429/) });
  });

  it("treats a failed interaction as a refusal and skips empty transcripts", async () => {
    const failed = vi.fn().mockResolvedValue(ok(interaction("", "failed")));
    await expect(
      new GeminiEvaluationProvider("k", "m", failed).evaluate(input),
    ).rejects.toMatchObject({ code: "refusal" });
    const never = vi.fn();
    await expect(
      new GeminiEvaluationProvider("k", "m", never).evaluate({ ...input, transcript: " " }),
    ).rejects.toMatchObject({ code: "empty_transcript" });
    expect(never).not.toHaveBeenCalled();
  });
});

describe("Gemini response helpers", () => {
  it("joins the text of model_output steps only", () => {
    expect(interactionText(interaction('{"a":1}')).text).toBe('{"a":1}');
  });
  it("parses fenced JSON", () => {
    expect(parseJsonAnswer('```json\n{"a":1}\n```')).toEqual({ a: 1 });
  });
});
