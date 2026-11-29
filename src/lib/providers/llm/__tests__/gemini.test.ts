import { describe, expect, it, vi } from "vitest";
import fixture from "../../../../../fixtures/ai/evaluation.json";
import { buildJsonModeRules, EVALUATION_RULES } from "@/lib/prompts/evaluation";
import { extractJson, GeminiEvaluationProvider, GEMINI_MAX_VALIDATION_RETRIES } from "../gemini";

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
const two = { ...fixture, students: fixture.students.slice(0, 2) };
const noSleep = async () => {};
const reply = (text: string, extra: Record<string, unknown> = {}) =>
  new Response(
    JSON.stringify({
      candidates: [{ content: { parts: [{ text }] }, finishReason: "STOP" }],
      modelVersion: "gemini-x",
      ...extra,
    }),
    { status: 200 },
  );

describe("GeminiEvaluationProvider", () => {
  it("calls generateContent in JSON mode with the API key header and validates output", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(reply(JSON.stringify(two)));
    const r = await new GeminiEvaluationProvider("k", "gemini-test", fetchImpl, noSleep).evaluate(
      input,
    );
    expect(r.output.students).toHaveLength(2);
    expect(r.model).toBe("gemini-x");
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toContain("/models/gemini-test:generateContent");
    expect(init.headers["x-goog-api-key"]).toBe("k");
    const body = JSON.parse(init.body);
    expect(body.generationConfig.responseMimeType).toBe("application/json");
    expect(body.systemInstruction.parts[0].text).toContain("JSON ŞEMASI");
    expect(body.systemInstruction.parts[0].text).not.toContain("submit_evaluation aracını");
    expect(body.contents[0].parts[0].text).toContain("<transcript>");
  });

  it("retries with the validation error, accepting fenced JSON", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(reply("not json at all"))
      .mockResolvedValueOnce(reply(JSON.stringify({ ...two, students: [two.students[0]] })))
      .mockResolvedValueOnce(reply("```json\n" + JSON.stringify(two) + "\n```"));
    const r = await new GeminiEvaluationProvider("k", "m", fetchImpl, noSleep).evaluate(input);
    expect(r.output.students).toHaveLength(2);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(JSON.parse(fetchImpl.mock.calls[2][1].body).contents.at(-1).parts[0].text).toMatch(
      /missing students: Öğrenci_2/,
    );
  });

  it("gives up after the retry budget", async () => {
    const fetchImpl = vi.fn().mockImplementation(async () => reply("{}"));
    await expect(
      new GeminiEvaluationProvider("k", "m", fetchImpl, noSleep).evaluate(input),
    ).rejects.toMatchObject({ code: "invalid_output" });
    expect(fetchImpl).toHaveBeenCalledTimes(GEMINI_MAX_VALIDATION_RETRIES + 1);
  });

  it("maps safety blocks to refusal and HTTP errors to provider_error", async () => {
    const blocked = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ candidates: [], promptFeedback: { blockReason: "SAFETY" } })),
      );
    await expect(
      new GeminiEvaluationProvider("k", "m", blocked, noSleep).evaluate(input),
    ).rejects.toMatchObject({ code: "refusal" });
    const bad = vi.fn().mockResolvedValue(new Response("bad key", { status: 400 }));
    await expect(
      new GeminiEvaluationProvider("k", "m", bad, noSleep).evaluate(input),
    ).rejects.toMatchObject({ code: "provider_error" });
  });
});

describe("prompt helpers", () => {
  it("JSON-mode rules replace only rule 12", () => {
    const r = buildJsonModeRules({ type: "object" });
    expect(r).toContain("1. Her öğrenciyi yalnızca KENDİ");
    expect(r).toContain("TEK bir JSON nesnesi");
    expect(r.length).toBeGreaterThan(EVALUATION_RULES.length - 200);
  });
  it("extractJson handles fences and surrounding text", () => {
    expect(extractJson('Sure: ```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(extractJson('{"a":{"b":2}} trailing')).toEqual({ a: { b: 2 } });
    expect(() => extractJson("nope")).toThrow();
  });
});
