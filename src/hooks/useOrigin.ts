"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** window.location.origin without a hydration mismatch ("" during SSR). */
export function useOrigin(): string {
  return useSyncExternalStore(
    noop,
    () => window.location.origin,
    () => "",
  );
}
