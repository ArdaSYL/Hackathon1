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
