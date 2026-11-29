import { describe, expect, it } from "vitest";
import { isArchivedAssessment, splitArchived } from "../archive";

const current = new Set(["g-new"]);

describe("isArchivedAssessment (ADR-026)", () => {
  it("archives closed tests", () => {
    expect(isArchivedAssessment({ status: "closed", group_id: null }, current)).toBe(true);
    expect(isArchivedAssessment({ status: "closed", group_id: "g-new" }, current)).toBe(true);
  });
  it("archives copies of a replaced grouping, whatever their status", () => {
    expect(isArchivedAssessment({ status: "published", group_id: "g-old" }, current)).toBe(true);
    expect(isArchivedAssessment({ status: "live", group_id: "g-old" }, current)).toBe(true);
  });
  it("keeps drafts, waiting and live tests of the current grouping", () => {
    expect(isArchivedAssessment({ status: "draft", group_id: null }, current)).toBe(false);
    expect(isArchivedAssessment({ status: "published", group_id: null }, current)).toBe(false);
    expect(isArchivedAssessment({ status: "live", group_id: "g-new" }, current)).toBe(false);
  });
  it("splits a list in order", () => {
    const list = [
      { id: 1, status: "live" as const, group_id: null },
      { id: 2, status: "closed" as const, group_id: null },
      { id: 3, status: "published" as const, group_id: "g-old" },
    ];
    const { active, archived } = splitArchived(list, current);
    expect(active.map((a) => a.id)).toEqual([1]);
    expect(archived.map((a) => a.id)).toEqual([2, 3]);
  });
});
