import type { Obj } from "./util";

// Remaining-time counters tick down on their own, so they can't be "confirmed" by equality.
const COUNTDOWN = /^relative(Hour|Minute)To/;

export function leaves(o: Obj, prefix: string[] = []): { path: string[]; value: unknown }[] {
  return Object.entries(o).flatMap(([k, v]) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? leaves(v as Obj, [...prefix, k])
      : [{ path: [...prefix, k], value: v }],
  );
}

export const getPath = (o: Obj, path: string[]): unknown =>
  path.reduce<unknown>((a, k) => (a && typeof a === "object" ? (a as Obj)[k] : undefined), o);

/**
 * Builds the check "does this state show what we asked for?". `expected` is either a partial state
 * (every value in it must match, except countdown counters) or a predicate on the fresh state.
 */
export function matcher(expected: unknown): (state: Obj) => boolean {
  if (typeof expected === "function") return expected as (state: unknown) => boolean;
  const want = leaves(expected as Obj).filter((l) => !COUNTDOWN.test(l.path[l.path.length - 1]));
  return (state) => want.every((l) => getPath(state, l.path) === l.value);
}
