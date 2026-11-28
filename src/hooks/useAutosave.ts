"use client";

import { useCallback, useRef, useState } from "react";

export type SaveState = "idle" | "saving" | "retrying" | "failed";

/** EXM-05 — optimistic answer save with up to 3 attempts per answer. */
export function useAutosave(attemptId: string | null) {
  const [state, setState] = useState<SaveState>("idle");
  const latest = useRef(new Map<string, number>());

  const save = useCallback(
    async (questionId: string, selectedIndex: number | null) => {
      if (!attemptId) return false;
      const token = (latest.current.get(questionId) ?? 0) + 1;
      latest.current.set(questionId, token);
      setState("saving");
      for (let i = 0; i < 3; i++) {
        if (latest.current.get(questionId) !== token) return true; // superseded by a newer choice
        try {
          const res = await fetch(`/api/attempts/${attemptId}/answers`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ questionId, selectedIndex }),
          });
          if (res.ok) {
            setState("idle");
            return true;
          }
          if (res.status === 409) {
            setState("failed");
            return false; // expired / submitted — retrying will not help
          }
        } catch {
          // network error → retry
        }
        setState("retrying");
        await new Promise((r) => setTimeout(r, 600 * (i + 1)));
      }
      setState("failed");
      return false;
    },
    [attemptId],
  );
  return { save, state };
}
