import { describe, expect, it } from "vitest";
import { getPath, leaves, matcher } from "./verify";

describe("leaves / getPath", () => {
  it("lists nested values with their paths", () => {
    expect(leaves({ a: { b: 1, c: [2] }, d: "x" })).toEqual([
      { path: ["a", "b"], value: 1 },
      { path: ["a", "c"], value: [2] },
      { path: ["d"], value: "x" },
    ]);
  });
  it("reads a path safely", () => {
    expect(getPath({ a: { b: 1 } }, ["a", "b"])).toBe(1);
    expect(getPath({ a: 1 }, ["a", "b", "c"])).toBeUndefined();
  });
});

describe("matcher", () => {
  it("requires every expected value to be in the state", () => {
    const ok = matcher({ temperature: { targetTemperature: 22 } });
    expect(ok({ temperature: { targetTemperature: 22, unit: "C" } })).toBe(true);
    expect(ok({ temperature: { targetTemperature: 21 } })).toBe(false);
    expect(ok({})).toBe(false);
  });
  it("ignores countdown counters, which tick down by themselves", () => {
    const ok = matcher({ timer: { relativeHourToStop: 3, other: 1 } });
    expect(ok({ timer: { relativeHourToStop: 2, other: 1 } })).toBe(true);
    expect(ok({ timer: { relativeHourToStop: 3, other: 2 } })).toBe(false);
  });
  it("accepts a predicate instead of a partial state", () => {
    const ok = matcher((s: unknown) => (s as { x?: number }).x === 1);
    expect(ok({ x: 1 })).toBe(true);
    expect(ok({ x: 2 })).toBe(false);
  });
});
