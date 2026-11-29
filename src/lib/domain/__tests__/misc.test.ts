import { describe, expect, it } from "vitest";
import {
  generateJoinCode,
  isValidJoinCodeFormat,
  JOIN_CODE_ALPHABET,
  normalizeJoinCode,
} from "../joinCode";
import { createRng } from "../random";
import { learningGain, summarizeScores } from "../stats";
import { foldTurkish, levenshtein, normalizeText } from "../textNormalize";

describe("join codes (CLS-02)", () => {
  it("6 chars without confusing characters", () => {
    const rng = createRng(5);
    for (let i = 0; i < 200; i++) {
      const code = generateJoinCode(rng);
      expect(code).toHaveLength(6);
      expect(code).not.toMatch(/[0O1I]/);
      expect([...code].every((c) => JOIN_CODE_ALPHABET.includes(c))).toBe(true);
      expect(isValidJoinCodeFormat(code)).toBe(true);
    }
    expect(normalizeJoinCode(" fen7a2 ")).toBe("FEN7A2");
  });
});

describe("stats", () => {
  it("summarizes", () => {
    expect(summarizeScores([10, 20, 30, 40])).toEqual({
      count: 4,
      average: 25,
      median: 25,
      max: 40,
      min: 10,
    });
    expect(summarizeScores([]).count).toBe(0);
  });
  it("learning gain (POST-03)", () => {
    expect(learningGain(40, 70)).toEqual({ gain: 30, normalized: 0.5 });
    expect(learningGain(100, 100).normalized).toBe(0);
  });
});

describe("text normalisation", () => {
  it("folds Turkish", () => {
    expect(foldTurkish("ÇĞIİÖŞÜ çğıiöşü")).toBe("cgiiosu cgiiosu");
    expect(normalizeText("Kütle, ağırlık!")).toBe("kutle agirlik");
    expect(levenshtein("kitten", "sitting")).toBe(3);
  });
});

import { storageKeyFor, validateAudioFile } from "../audioFiles";

describe("audio files", () => {
  it("validates type and size", () => {
    expect(validateAudioFile({ name: "a.M4A", size: 10 }, 25)).toBeNull();
    expect(validateAudioFile({ name: "a.pdf", size: 10 }, 25)).toBe("unsupported_type");
    expect(validateAudioFile({ name: "a.mp3", size: 26 * 1024 * 1024 }, 25)).toBe("too_large");
  });
  it("builds a safe storage key under class/session", () => {
    expect(storageKeyFor("c", "s", "audioSelinÖzdemir 1.m4a", "u1")).toBe(
      "c/s/u1-audioSelinOzdemir_1.m4a",
    );
  });
});

import { remainingMs } from "../countdown";

describe("remainingMs", () => {
  it("is null (not 0) while endsAt is unknown — must never trigger auto-submit", () => {
    expect(remainingMs(null, 1000, 0)).toBeNull();
    expect(remainingMs(undefined, 1000, 0)).toBeNull();
    expect(remainingMs("garbage", 1000, 0)).toBeNull();
  });
  it("uses the server offset and clamps at 0", () => {
    const end = new Date(60_000).toISOString();
    expect(remainingMs(end, 10_000, 0)).toBe(50_000);
    expect(remainingMs(end, 10_000, 5_000)).toBe(45_000);
    expect(remainingMs(end, 90_000, 0)).toBe(0);
  });
});
