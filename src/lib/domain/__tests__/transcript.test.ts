import { describe, expect, it } from "vitest";
import { buildMaskMap } from "../masking";
import {
  computeSpeakingStats,
  formatTimestamp,
  formatTranscriptForLLM,
  isNoiseSegment,
  mergeSegments,
  parseTimestamp,
} from "../transcript";

describe("mergeSegments (H-03)", () => {
  it("adds offsets, filters noise and sorts by start then student", () => {
    const merged = mergeSegments([
      {
        studentId: "b",
        offsetSeconds: 0,
        segments: [
          { start: 5, end: 8, text: "  Kuvvet bir itme   veya çekmedir. " },
          { start: 20, end: 22, text: "..." },
          { start: 30, end: 33, text: "Altyazı M.K." },
        ],
      },
      {
        studentId: "a",
        offsetSeconds: 2,
        segments: [
          { start: 3, end: 4, text: "Evet." },
          { start: 0, end: 1, text: "Merhaba" },
        ],
      },
    ]);
    expect(merged.map((s) => [s.studentId, s.start, s.text])).toEqual([
      ["a", 2, "Merhaba"],
      ["a", 5, "Evet."],
      ["b", 5, "Kuvvet bir itme veya çekmedir."],
    ]);
  });
});

describe("isNoiseSegment", () => {
  it.each([
    "",
    "  ",
    "...",
    "?!",
    "Altyazı M.K.",
    "İzlediğiniz için teşekkürler.",
    "Abone olmayı unutmayın!",
  ])("%j is noise", (t) => expect(isNoiseSegment(t)).toBe(true));
  it("keeps real speech that merely contains a pattern word", () => {
    expect(
      isNoiseSegment(
        "Sürtünme kuvveti hareketi yavaşlatır, izlediğiniz için teşekkürler demeyelim",
      ),
    ).toBe(false);
    expect(isNoiseSegment("Evet")).toBe(false);
  });
});

describe("computeSpeakingStats (TRN-04)", () => {
  it("computes seconds, words and share; includes silent students", () => {
    const stats = computeSpeakingStats(
      [
        { studentId: "a", start: 0, end: 30, text: "bir iki üç" },
        { studentId: "b", start: 30, end: 40, text: "dört beş" },
        { studentId: "a", start: 40, end: 50, text: "altı" },
      ],
      ["a", "b", "c"],
    );
    const by = Object.fromEntries(stats.map((s) => [s.studentId, s]));
    expect(by.a).toEqual({ studentId: "a", speakingSeconds: 40, wordCount: 4, sharePercent: 80 });
    expect(by.b.sharePercent).toBe(20);
    expect(by.c).toEqual({ studentId: "c", speakingSeconds: 0, wordCount: 0, sharePercent: 0 });
  });
});

describe("timestamps", () => {
  it("formats and parses mm:ss", () => {
    expect(formatTimestamp(205.7)).toBe("03:25");
    expect(formatTimestamp(3725)).toBe("62:05");
    expect(parseTimestamp("03:25")).toBe(205);
    expect(parseTimestamp("1:02:05")).toBe(3725);
    expect(parseTimestamp("3:75")).toBeNull();
    expect(parseTimestamp("abc")).toBeNull();
  });
});

describe("formatTranscriptForLLM", () => {
  it("uses mask labels and masks names inside the text", () => {
    const map = buildMaskMap([
      { id: "z", fullName: "Zeynep Demir" },
      { id: "a", fullName: "Ahmet Kaya" },
    ]);
    const out = formatTranscriptForLLM(
      [
        { studentId: "a", start: 12, end: 15, text: "Zeynep, sen anlatır mısın?" },
        { studentId: "z", start: 18, end: 20, text: "Tamam Ahmet Kaya." },
      ],
      map,
    );
    expect(out).toBe(
      "[00:12] Öğrenci_1: Öğrenci_2, sen anlatır mısın?\n[00:18] Öğrenci_2: Tamam Öğrenci_1.",
    );
    expect(out).not.toMatch(/Ahmet|Zeynep|Kaya/);
  });
});
