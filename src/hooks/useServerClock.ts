"use client";

import { useEffect, useState } from "react";

/** EXM-03 — offset = serverNow - Date.now(); never trust the client clock alone. */
export function useServerClock(initialServerNow?: string) {
  const [offset, setOffset] = useState(() =>
    initialServerNow ? new Date(initialServerNow).getTime() - Date.now() : 0,
  );
  useEffect(() => {
    let cancelled = false;
    const t0 = Date.now();
    fetch("/api/time", { cache: "no-store" })
      .then((r) => r.json() as Promise<{ now: string }>)
      .then(({ now }) => {
        const rtt = Date.now() - t0;
        if (!cancelled) setOffset(new Date(now).getTime() + rtt / 2 - Date.now());
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  return offset;
}

/** Remaining ms until `endsAt` on the server clock, ticking every 500 ms. */
export function useCountdown(endsAt: string | null, offset: number) {
  const calc = () => (endsAt ? Math.max(0, new Date(endsAt).getTime() - (Date.now() + offset)) : 0);
  const [left, setLeft] = useState(calc);
  useEffect(() => {
    if (!endsAt) return;
    const id = setInterval(
      () => setLeft(Math.max(0, new Date(endsAt).getTime() - (Date.now() + offset))),
      500,
    );
    return () => clearInterval(id);
  }, [endsAt, offset]);
  return endsAt ? left : 0;
}

export function formatCountdown(ms: number) {
  const s = Math.ceil(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}
