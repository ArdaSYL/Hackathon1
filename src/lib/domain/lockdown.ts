/**
 * SEC-01..03 — pure event → violation reducer used by `useExamLockdown`.
 * Bursts (blur + visibilitychange within 500 ms) collapse into one violation; the student is
 * "away" until the page is visible, focused and (if supported) fullscreen again.
 */
export type ViolationType =
  "visibility_hidden" | "window_blur" | "fullscreen_exit" | "copy" | "paste" | "context_menu";

export type LockdownEventType =
  | "visibility_hidden"
  | "visibility_visible"
  | "window_blur"
  | "window_focus"
  | "fullscreen_exit"
  | "fullscreen_enter"
  | "copy"
  | "cut"
  | "paste"
  | "context_menu";

export interface LockdownEvent {
  type: LockdownEventType;
  at: number;
}

export interface LockdownState {
  hidden: boolean;
  blurred: boolean;
  notFullscreen: boolean;
  away: boolean;
  awaySince: number | null;
  lastLeaveViolationAt: number | null;
  lastInstantViolation: Partial<Record<ViolationType, number>>;
}

export type LockdownAction =
  | { kind: "violation"; type: ViolationType; at: number }
  | { kind: "return"; at: number; durationMs: number };

export interface LockdownOptions {
  fullscreenSupported: boolean;
  debounceMs?: number;
}

export const LOCKDOWN_DEBOUNCE_MS = 500;

export function initialLockdownState(): LockdownState {
  return {
    hidden: false,
    blurred: false,
    notFullscreen: false,
    away: false,
    awaySince: null,
    lastLeaveViolationAt: null,
    lastInstantViolation: {},
  };
}

export function reduceLockdownEvent(
  state: LockdownState,
  event: LockdownEvent,
  opts: LockdownOptions,
): { state: LockdownState; actions: LockdownAction[] } {
  const debounce = opts.debounceMs ?? LOCKDOWN_DEBOUNCE_MS;
  const s: LockdownState = { ...state, lastInstantViolation: { ...state.lastInstantViolation } };
  const actions: LockdownAction[] = [];

  const leave = (flag: "hidden" | "blurred" | "notFullscreen", type: ViolationType) => {
    s[flag] = true;
    if (!s.away) {
      s.away = true;
      s.awaySince = event.at;
      const recent =
        s.lastLeaveViolationAt !== null && event.at - s.lastLeaveViolationAt < debounce;
      if (!recent) {
        actions.push({ kind: "violation", type, at: event.at });
        s.lastLeaveViolationAt = event.at;
      }
    }
  };
  const back = (flag: "hidden" | "blurred" | "notFullscreen") => {
    s[flag] = false;
    if (s.away && !s.hidden && !s.blurred && !(opts.fullscreenSupported && s.notFullscreen)) {
      actions.push({
        kind: "return",
        at: event.at,
        durationMs: Math.max(0, event.at - (s.awaySince ?? event.at)),
      });
      s.away = false;
      s.awaySince = null;
    }
  };
  const instant = (type: ViolationType) => {
    const last = s.lastInstantViolation[type];
    if (last === undefined || event.at - last >= debounce) {
      actions.push({ kind: "violation", type, at: event.at });
      s.lastInstantViolation[type] = event.at;
    }
  };

  switch (event.type) {
    case "visibility_hidden":
      leave("hidden", "visibility_hidden");
      break;
    case "window_blur":
      leave("blurred", "window_blur");
      break;
    case "fullscreen_exit":
      if (opts.fullscreenSupported) leave("notFullscreen", "fullscreen_exit");
      break;
    case "visibility_visible":
      back("hidden");
      break;
    case "window_focus":
      back("blurred");
      break;
    case "fullscreen_enter":
      back("notFullscreen");
      break;
    case "copy":
    case "cut":
      instant("copy");
      break;
    case "paste":
      instant("paste");
      break;
    case "context_menu":
      instant("context_menu");
      break;
  }
  return { state: s, actions };
}

/** Folds a whole event list (used in tests and for replay). */
export function reduceLockdownEvents(
  events: readonly LockdownEvent[],
  opts: LockdownOptions,
  initial: LockdownState = initialLockdownState(),
): { state: LockdownState; actions: LockdownAction[] } {
  let state = initial;
  const actions: LockdownAction[] = [];
  for (const e of [...events].sort((a, b) => a.at - b.at)) {
    const r = reduceLockdownEvent(state, e, opts);
    state = r.state;
    actions.push(...r.actions);
  }
  return { state, actions };
}
