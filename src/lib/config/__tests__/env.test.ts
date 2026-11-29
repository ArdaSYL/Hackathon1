import { describe, expect, it } from "vitest";
import { DEFAULT_ANTHROPIC_MODEL, DEFAULT_GEMINI_MODEL, parseServerEnv } from "../env";

describe("parseServerEnv", () => {
  it("defaults to mock mode without any keys", () => {
    const env = parseServerEnv({});
    expect(env.MOCK_AI).toBe(true);
    expect(env.MOCK_STT).toBe(true);
    expect(env.STT_PROVIDER).toBe("openai");
    expect(env.ANTHROPIC_MODEL).toBe(DEFAULT_ANTHROPIC_MODEL);
    expect(env.MAX_AUDIO_MB).toBe(25);
  });

  it("requires ANTHROPIC_API_KEY when MOCK_AI=false", () => {
    expect(() => parseServerEnv({ MOCK_AI: "false" })).toThrow(/ANTHROPIC_API_KEY/);
    expect(parseServerEnv({ MOCK_AI: "false", ANTHROPIC_API_KEY: "x" }).MOCK_AI).toBe(false);
  });

  it("requires OPENAI_API_KEY for real openai STT", () => {
    expect(() => parseServerEnv({ MOCK_STT: "false" })).toThrow(/OPENAI_API_KEY/);
  });

  it("requires FASTER_WHISPER_URL for faster-whisper", () => {
    expect(() => parseServerEnv({ MOCK_STT: "false", STT_PROVIDER: "faster-whisper" })).toThrow(
      /FASTER_WHISPER_URL/,
    );
  });

  it("requires GEMINI_API_KEY (not the Anthropic key) when AI_PROVIDER=gemini", () => {
    expect(() => parseServerEnv({ MOCK_AI: "false", AI_PROVIDER: "gemini" })).toThrow(
      /GEMINI_API_KEY/,
    );
    const env = parseServerEnv({ MOCK_AI: "false", AI_PROVIDER: "gemini", GEMINI_API_KEY: "g" });
    expect(env.AI_PROVIDER).toBe("gemini");
    expect(env.GEMINI_MODEL).toBe(DEFAULT_GEMINI_MODEL);
  });
});
