import { describe, expect, it } from "vitest";
import { buildMaskMap } from "../masking";
import {
  cleanMeetingSegments,
  countMeetingWords,
  formatMeetingTranscriptForLLM,
  formatTimestamp,
  isNoiseSegment,
  parseTimestamp,
} from "../transcript";

describe("cleanMeetingSegments (H-03, ADR-022)", () => {
  it("filters noise, normalises whitespace and sorts by start", () => {
    const out = cleanMeetingSegments([
      { start: 5, end: 8, text: "  Kuvvet bir itme   veya çekmedir. " },
      { start: 20, end: 22, text: "..." },
      { start: 30, end: 33, text: "Altyazı M.K." },
      { start: 3, end: 4, text: "Evet." },
      { start: 0, end: 1, text: "Merhaba" },
    ]);
    expect(out.map((s) => [s.start, s.text])).toEqual([
      [0, "Merhaba"],
      [3, "Evet."],
      [5, "Kuvvet bir itme veya çekmedir."],
    ]);
  });
  it("counts words across the meeting", () => {
    expect(
      countMeetingWords([
        { start: 0, end: 1, text: "bir iki üç" },
        { start: 1, end: 2, text: "dört" },
      ]),
    ).toBe(4);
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

describe("formatMeetingTranscriptForLLM", () => {
  it("writes timestamped lines and masks names spoken in the meeting", () => {
    const map = buildMaskMap([
      { id: "z", fullName: "Zeynep Demir" },
      { id: "a", fullName: "Ahmet Kaya" },
    ]);
    const out = formatMeetingTranscriptForLLM(
      [
        { start: 12, end: 15, text: "Zeynep, sen anlatır mısın?" },
        { start: 18, end: 20, text: "Tamam Ahmet Kaya." },
      ],
      map,
    );
    expect(out).toBe("[00:12] Öğrenci_2, sen anlatır mısın?\n[00:18] Tamam Öğrenci_1.");
    expect(out).not.toMatch(/Ahmet|Zeynep|Kaya/);
  });
});
