import { describe, expect, it } from "vitest";
import {
  canReschedule,
  fromTurkeyInputValue,
  isDueToStart,
  POST_TEST_DELAY_MINUTES,
  postTestStartAt,
  scheduledLiveWindow,
  statusWhenDue,
  toTurkeyInputValue,
} from "../meetings";

describe("postTestStartAt (ADR-021)", () => {
  it("opens 40 minutes after the meeting", () => {
    expect(POST_TEST_DELAY_MINUTES).toBe(40);
    expect(postTestStartAt("2026-12-01T10:00:00.000Z")).toBe("2026-12-01T10:40:00.000Z");
  });
  it("is null without a (valid) meeting time", () => {
    expect(postTestStartAt(null)).toBeNull();
    expect(postTestStartAt("nope")).toBeNull();
  });
});

describe("isDueToStart", () => {
  const at = "2026-12-01T10:40:00.000Z";
  const t0 = new Date(at).getTime();
  it("starts a published test once its time has come", () => {
    expect(isDueToStart({ status: "published", scheduled_start_at: at }, t0)).toBe(true);
    expect(isDueToStart({ status: "published", scheduled_start_at: at }, t0 - 1)).toBe(false);
  });
  it("ignores unscheduled, draft, live and closed tests", () => {
    expect(isDueToStart({ status: "published", scheduled_start_at: null }, t0)).toBe(false);
    expect(isDueToStart({ status: "draft", scheduled_start_at: at }, t0)).toBe(false);
    expect(isDueToStart({ status: "live", scheduled_start_at: at }, t0)).toBe(false);
    expect(isDueToStart({ status: "closed", scheduled_start_at: at }, t0)).toBe(false);
  });
});

describe("scheduledLiveWindow / canReschedule", () => {
  it("anchors the window at the scheduled time", () => {
    expect(scheduledLiveWindow("2026-12-01T10:40:00.000Z", 20)).toEqual({
      started_at: "2026-12-01T10:40:00.000Z",
      ends_at: "2026-12-01T11:00:00.000Z",
    });
  });
  it("only moves tests that have not opened", () => {
    expect(canReschedule({ status: "published", scheduled_start_at: null })).toBe(true);
    expect(canReschedule({ status: "live", scheduled_start_at: null })).toBe(false);
  });
});

describe("statusWhenDue", () => {
  it("is live inside the window and closed once it is over", () => {
    const at = "2026-12-01T10:40:00.000Z";
    const t0 = new Date(at).getTime();
    expect(statusWhenDue(at, 20, t0 + 60_000)).toBe("live");
    expect(statusWhenDue(at, 20, t0 + 20 * 60_000)).toBe("closed");
  });
});

describe("Turkey time input helpers", () => {
  it("round-trips through the datetime-local value in UTC+3", () => {
    expect(toTurkeyInputValue("2026-12-01T07:30:00.000Z")).toBe("2026-12-01T10:30");
    expect(fromTurkeyInputValue("2026-12-01T10:30")).toBe("2026-12-01T10:30:00+03:00");
    expect(new Date(fromTurkeyInputValue("2026-12-01T10:30")!).toISOString()).toBe(
      "2026-12-01T07:30:00.000Z",
    );
  });
  it("handles empty and malformed values", () => {
    expect(toTurkeyInputValue(null)).toBe("");
    expect(fromTurkeyInputValue("")).toBeNull();
    expect(fromTurkeyInputValue("2026-13-45T99:99")).toBeNull();
  });
});
