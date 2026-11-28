import { describe, expect, it } from "vitest";
import { suggestGroupSize } from "../groupSize";

describe("suggestGroupSize (MTC-01)", () => {
  it("uses difficulty base for large classes", () => {
    expect(suggestGroupSize(24, "easy").size).toBe(3);
    expect(suggestGroupSize(24, "medium").size).toBe(4);
    expect(suggestGroupSize(24, "hard").size).toBe(4);
  });
  it("small classes", () => {
    expect(suggestGroupSize(6, "medium").size).toBe(2);
    expect(suggestGroupSize(12, "medium").size).toBe(3);
    expect(suggestGroupSize(12, "easy").size).toBe(3);
  });
  it("always within 2..5", () => {
    for (let n = 1; n <= 40; n++)
      for (const d of ["easy", "medium", "hard"] as const) {
        const s = suggestGroupSize(n, d).size;
        expect(s).toBeGreaterThanOrEqual(2);
        expect(s).toBeLessThanOrEqual(5);
      }
  });
  it("returns a Turkish rationale", () => {
    expect(suggestGroupSize(24, "medium").rationale).toBe(
      "24 öğrenci, orta zorluk → 4 kişilik 6 grup önerildi.",
    );
  });
});
