import { describe, expect, it } from "vitest";
import { reduceLockdownEvents } from "../lockdown";

const fs = { fullscreenSupported: true };

describe("reduceLockdownEvents (SEC-02/03)", () => {
  it("collapses blur + visibility_hidden into one violation and reports duration on return", () => {
    const { actions, state } = reduceLockdownEvents(
      [
        { type: "window_blur", at: 1000 },
        { type: "visibility_hidden", at: 1100 },
        { type: "visibility_visible", at: 6000 },
        { type: "window_focus", at: 6100 },
      ],
      fs,
    );
    expect(actions).toEqual([
      { kind: "violation", type: "window_blur", at: 1000 },
      { kind: "return", at: 6100, durationMs: 5100 },
    ]);
    expect(state.away).toBe(false);
  });

  it("stays away until fullscreen is re-entered when supported", () => {
    const { actions, state } = reduceLockdownEvents(
      [
        { type: "fullscreen_exit", at: 0 },
        { type: "window_focus", at: 100 },
      ],
      fs,
    );
    expect(actions).toEqual([{ kind: "violation", type: "fullscreen_exit", at: 0 }]);
    expect(state.away).toBe(true);
    const back = reduceLockdownEvents([{ type: "fullscreen_enter", at: 3000 }], fs, state);
    expect(back.actions).toEqual([{ kind: "return", at: 3000, durationMs: 3000 }]);
  });

  it("ignores fullscreen events when fullscreen is unsupported (iOS Safari)", () => {
    const { actions } = reduceLockdownEvents([{ type: "fullscreen_exit", at: 0 }], {
      fullscreenSupported: false,
    });
    expect(actions).toEqual([]);
  });

  it("counts separate departures separately, but debounces flapping within 500 ms", () => {
    const { actions } = reduceLockdownEvents(
      [
        { type: "visibility_hidden", at: 0 },
        { type: "visibility_visible", at: 100 },
        { type: "visibility_hidden", at: 300 }, // within 500ms of the last violation → merged
        { type: "visibility_visible", at: 900 },
        { type: "visibility_hidden", at: 5000 },
      ],
      fs,
    );
    expect(actions.filter((a) => a.kind === "violation")).toHaveLength(2);
  });

  it("copy / cut / paste / context menu are instant violations with debounce", () => {
    const { actions } = reduceLockdownEvents(
      [
        { type: "copy", at: 0 },
        { type: "cut", at: 100 },
        { type: "paste", at: 200 },
        { type: "context_menu", at: 300 },
        { type: "copy", at: 2000 },
      ],
      fs,
    );
    expect(actions.map((a) => (a.kind === "violation" ? a.type : a.kind))).toEqual([
      "copy",
      "paste",
      "context_menu",
      "copy",
    ]);
  });
});
