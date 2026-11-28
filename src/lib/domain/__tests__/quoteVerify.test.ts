import { describe, expect, it } from "vitest";
import { verifyQuote, verifyQuotes } from "../quoteVerify";

const segs = [
  { start: 190, text: "Bence şöyle." },
  { start: 205, text: "Kütle aslında cismin ağırlığıdır, ikisi aynı şey." },
  { start: 212, text: "Yani tartıda gördüğümüz sayı." },
];

describe("verifyQuote (AI-04)", () => {
  it("accepts an exact quote ignoring case, punctuation and Turkish letters", () => {
    expect(verifyQuote("kutle aslinda cismin agirligidir ikisi ayni sey", segs)).toEqual({
      quoteVerified: true,
      timestampSec: 205,
    });
  });
  it("accepts a quote spanning two segments", () => {
    expect(verifyQuote("ikisi aynı şey. Yani tartıda", segs).quoteVerified).toBe(true);
  });
  it("accepts ≥80% token overlap and fixes the timestamp", () => {
    const r = verifyQuote("Kütle cismin ağırlığıdır, ikisi tamamen aynı şey", segs, 10);
    expect(r.quoteVerified).toBe(true);
    expect(r.timestampSec).toBe(205);
  });
  it("rejects fabricated quotes", () => {
    const r = verifyQuote("Yerçekimi uzayda yoktur", segs, 42);
    expect(r).toEqual({ quoteVerified: false, timestampSec: 42 });
  });
  it("only searches the given student's segments", () => {
    expect(verifyQuote("kütle aslında cismin ağırlığıdır", [], null).quoteVerified).toBe(false);
  });
  it("verifyQuotes maps a list", () => {
    const out = verifyQuotes(
      [{ quote: "Bence şöyle", timestampSec: null, explanation: "x" }],
      segs,
    );
    expect(out[0]).toMatchObject({ quoteVerified: true, timestampSec: 190, explanation: "x" });
  });
});
