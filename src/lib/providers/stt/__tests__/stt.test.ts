import { describe, expect, it, vi } from "vitest";
import { FasterWhisperSttProvider } from "../fasterWhisper";
import { MockSttProvider, STT_FIXTURES } from "../mock";
import { OpenAiSttProvider } from "../openai";

const noSleep = async () => {};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe("OpenAiSttProvider", () => {
  it("posts verbose_json/tr with the concept prompt and maps segments", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(
        json({
          language: "turkish",
          duration: 10,
          segments: [{ start: 0, end: 2.5, text: " Merhaba " }],
        }),
      );
    const p = new OpenAiSttProvider("key", "whisper-1", 25, fetchImpl, noSleep);
    const r = await p.transcribe({
      audio: new ArrayBuffer(10),
      filename: "a.m4a",
      language: "tr",
      prompt: "kütle, ağırlık",
    });
    expect(r.segments).toEqual([{ start: 0, end: 2.5, text: "Merhaba" }]);
    const [, init] = fetchImpl.mock.calls[0];
    const form = init.body as FormData;
    expect(form.get("language")).toBe("tr");
    expect(form.get("response_format")).toBe("verbose_json");
    expect(form.get("prompt")).toBe("kütle, ağırlık");
    expect(init.headers.Authorization).toBe("Bearer key");
  });

  it("retries 429/5xx twice", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response("", { status: 429 }))
      .mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockResolvedValueOnce(json({ segments: [] }));
    const r = await new OpenAiSttProvider("k", "whisper-1", 25, fetchImpl, noSleep).transcribe({
      audio: new ArrayBuffer(1),
      filename: "a.m4a",
      language: "tr",
    });
    expect(r.segments).toEqual([]);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it("rejects oversized files with a Turkish message without calling the API", async () => {
    const fetchImpl = vi.fn();
    const p = new OpenAiSttProvider("k", "whisper-1", 1, fetchImpl, noSleep);
    await expect(
      p.transcribe({ audio: new ArrayBuffer(2 * 1024 * 1024), filename: "a.m4a", language: "tr" }),
    ).rejects.toMatchObject({
      code: "file_too_large",
      message: expect.stringMatching(/Dosya çok büyük/),
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe("FasterWhisperSttProvider", () => {
  it("calls /transcribe with initial_prompt and api key", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(
        json({ segments: [{ start: 1, end: 2, text: "x" }], language: "tr", duration: 2 }),
      );
    const r = await new FasterWhisperSttProvider(
      "https://stt.example/",
      "secret",
      fetchImpl,
      noSleep,
    ).transcribe({
      audio: new ArrayBuffer(1),
      filename: "a.m4a",
      language: "tr",
      prompt: "kuvvet",
    });
    expect(fetchImpl.mock.calls[0][0]).toBe("https://stt.example/transcribe");
    expect((fetchImpl.mock.calls[0][1].body as FormData).get("initial_prompt")).toBe("kuvvet");
    expect(r.provider).toBe("faster-whisper");
  });
});

describe("MockSttProvider", () => {
  it("returns fixtures by index", async () => {
    const r = await new MockSttProvider().transcribe({
      audio: new ArrayBuffer(0),
      filename: "x",
      language: "tr",
      mockIndex: 1,
    });
    expect(r.segments[0].text).toBe(STT_FIXTURES[1].segments[0].text);
  });
});
