"use client";

import { useEffect, useState } from "react";

/** Current time, refreshed on an interval (for "updated 5 min ago" labels). Client-only data. */
export function useNow(intervalMs = 60_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
