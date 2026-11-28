"use client";

import { useEffect, useRef } from "react";

/** Calls `fn` every `ms` while `enabled` (also once immediately). */
export function usePolling(fn: () => void | Promise<void>, ms: number, enabled = true) {
  const ref = useRef(fn);
  useEffect(() => {
    ref.current = fn;
  });
  useEffect(() => {
    if (!enabled) return;
    void ref.current();
    const id = setInterval(() => void ref.current(), ms);
    return () => clearInterval(id);
  }, [ms, enabled]);
}
