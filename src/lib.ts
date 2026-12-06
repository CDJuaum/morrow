import { useEffect, useState } from "react";
import type { Account, Message } from "./state/types";

const DAY = 86_400_000;

/** List date: time today, "Yesterday", weekday this week, otherwise "28 Oct". */
export function listDate(ts: number, now = Date.now()): string {
  const d = new Date(ts), n = new Date(now);
  const startToday = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime();
  if (ts >= startToday) return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
  if (ts >= startToday - DAY) return "Yesterday";
  if (ts >= startToday - 6 * DAY) return d.toLocaleDateString([], { weekday: "short" });
  return d.toLocaleDateString([], { day: "numeric", month: "short" });
}

export const fullDate = (ts: number) =>
  new Date(ts).toLocaleString([], { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });

export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("");

export const accountOf = (accounts: Account[], m: Pick<Message, "accountId">) => accounts.find((a) => a.id === m.accountId);

export const preview = (body: string) => body.replace(/\s+/g, " ").trim();

export function useWindowWidth(): number {
  const [w, setW] = useState(window.innerWidth);
  useEffect(() => {
    const f = () => setW(window.innerWidth);
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  return w;
}

export function useStored<T extends string>(key: string, initial: T): [T, (v: T) => void] {
  const [v, setV] = useState<T>(() => (localStorage.getItem(key) as T | null) ?? initial);
  return [v, (x: T) => { localStorage.setItem(key, x); setV(x); }];
}
