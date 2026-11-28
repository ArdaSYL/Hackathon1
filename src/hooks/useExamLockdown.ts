"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  initialLockdownState,
  reduceLockdownEvent,
  type LockdownEventType,
  type LockdownState,
} from "@/lib/domain/lockdown";

export function isFullscreenSupported() {
  return (
    typeof document !== "undefined" &&
    !!document.documentElement.requestFullscreen &&
    document.fullscreenEnabled !== false
  );
}

/**
 * SEC-01..03 (SPEC §12.4). DOM events → pure `reduceLockdownEvent` → API calls.
 * Detection + deterrence; a browser can't truly lock a tab (SEC-08).
 */
export function useExamLockdown({
  attemptId,
  enabled,
  currentPosition,
}: {
  attemptId: string | null;
  enabled: boolean;
  currentPosition: number;
}) {
  const [away, setAway] = useState(false);
  const [supported] = useState(isFullscreenSupported);
  const stateRef = useRef<LockdownState>(initialLockdownState());
  const posRef = useRef(currentPosition);
  const lastViolationId = useRef<Promise<string | null> | null>(null);
  useEffect(() => {
    posRef.current = currentPosition;
  }, [currentPosition]);

  const dispatch = useCallback(
    (type: LockdownEventType) => {
      if (!attemptId) return;
      const { state, actions } = reduceLockdownEvent(
        stateRef.current,
        { type, at: Date.now() },
        { fullscreenSupported: supported },
      );
      stateRef.current = state;
      setAway(state.away);
      for (const a of actions) {
        if (a.kind === "violation") {
          lastViolationId.current = fetch(`/api/attempts/${attemptId}/violations`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ type: a.type, questionPosition: posRef.current }),
            keepalive: true,
          })
            .then((r) => r.json() as Promise<{ id: string | null }>)
            .then((r) => r.id)
            .catch(() => null);
        } else {
          const pending = lastViolationId.current;
          void pending?.then((id) => {
            if (id)
              void fetch(`/api/violations/${id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ durationMs: a.durationMs }),
              }).catch(() => {});
          });
        }
      }
    },
    [attemptId, supported],
  );

  useEffect(() => {
    if (!enabled || !attemptId) return;
    const onVis = () => dispatch(document.hidden ? "visibility_hidden" : "visibility_visible");
    const onBlur = () => dispatch("window_blur");
    const onFocus = () => dispatch("window_focus");
    const onFs = () =>
      dispatch(document.fullscreenElement ? "fullscreen_enter" : "fullscreen_exit");
    const block = (type: LockdownEventType) => (e: Event) => {
      e.preventDefault();
      dispatch(type);
    };
    const onCopy = block("copy");
    const onCut = block("cut");
    const onPaste = block("paste");
    const onCtx = block("context_menu");
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    document.addEventListener("fullscreenchange", onFs);
    document.addEventListener("copy", onCopy);
    document.addEventListener("cut", onCut);
    document.addEventListener("paste", onPaste);
    document.addEventListener("contextmenu", onCtx);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("fullscreenchange", onFs);
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("cut", onCut);
      document.removeEventListener("paste", onPaste);
      document.removeEventListener("contextmenu", onCtx);
    };
  }, [enabled, attemptId, dispatch]);

  /** Must be called from a click handler (user gesture). */
  const enterFullscreen = useCallback(async () => {
    if (!supported) return false;
    try {
      await document.documentElement.requestFullscreen();
      return true;
    } catch {
      return false;
    }
  }, [supported]);

  /** "Tam Ekrana Dön" / "Devam Et": re-enter fullscreen; also clears focus/visibility flags. */
  const resume = useCallback(async () => {
    if (supported && !document.fullscreenElement) await enterFullscreen();
    if (!document.hidden) dispatch("visibility_visible");
    if (document.hasFocus()) dispatch("window_focus");
  }, [supported, enterFullscreen, dispatch]);

  return { away, fullscreenSupported: supported, enterFullscreen, resume };
}
