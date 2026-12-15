import { describe, expect, it } from "vitest";
import {
  asUnits,
  availableTimers,
  buildReport,
  deepMerge,
  formatHM,
  humanize,
  isSupportedType,
  powerFromState,
  rangeOf,
  tempFieldFor,
  tempFromState,
  timerRemaining,
  washerSummary,
} from "./util";

// A temperature profile where the given fields are writable (mode "w") with a 18..30 range.
const writable = (...fields: string[]) => ({
  property: {
    temperature: Object.fromEntries(fields.map((f) => [f, { mode: ["r", "w"], value: { w: { min: 18, max: 30 } } }])),
  },
});

describe("powerFromState", () => {
  it("reads the air conditioner operation mode", () => {
    expect(powerFromState({ operation: { airConOperationMode: "POWER_ON" } })).toBe(true);
    expect(powerFromState({ operation: { airConOperationMode: "POWER_OFF" } })).toBe(false);
  });
  it("ignores airCleanOperationMode, which is not the main power", () => {
    expect(powerFromState({ operation: { airCleanOperationMode: "START" } })).toBeUndefined();
    expect(powerFromState({ operation: { airConOperationMode: "POWER_OFF", airCleanOperationMode: "ON" } })).toBe(
      false,
    );
  });
  it("is undefined when the state doesn't say", () => {
    expect(powerFromState({})).toBeUndefined();
  });
});

describe("tempFromState", () => {
  it("returns only the fields that are present", () => {
    expect(tempFromState({ temperature: { targetTemperature: 22, unit: "C" } })).toEqual({ target: 22, unit: "C" });
    expect(tempFromState({})).toEqual({});
  });
  it("includes the job mode", () => {
    expect(tempFromState({ airConJobMode: { currentJobMode: "HEAT" } })).toEqual({ mode: "HEAT" });
  });
});

describe("tempFieldFor", () => {
  it("picks the field by mode when there is no profile", () => {
    expect(tempFieldFor(null, "COOL")).toBe("coolTargetTemperature");
    expect(tempFieldFor(null, "AIR_DRY")).toBe("coolTargetTemperature");
    expect(tempFieldFor(null, "HEAT")).toBe("heatTargetTemperature");
    expect(tempFieldFor(null, "AUTO")).toBe("autoTargetTemperature");
  });
  it("cannot set the temperature in FAN mode", () => {
    expect(tempFieldFor(null, "FAN")).toBeUndefined();
    expect(tempFieldFor(writable("targetTemperature"), "FAN")).toBeUndefined();
  });
  it("falls back to targetTemperature when the mode field isn't writable", () => {
    expect(tempFieldFor(writable("targetTemperature"), "COOL")).toBe("targetTemperature");
    expect(tempFieldFor(writable("coolTargetTemperature"), "COOL")).toBe("coolTargetTemperature");
    expect(tempFieldFor(writable(), "COOL")).toBeUndefined();
  });
});

describe("rangeOf", () => {
  it("reads the writable range", () => {
    expect(rangeOf(writable("coolTargetTemperature"), "temperature", "coolTargetTemperature")).toEqual({
      min: 18,
      max: 30,
    });
  });
  it("is undefined without a range", () => {
    expect(rangeOf(null, "temperature", "x")).toBeUndefined();
    expect(rangeOf({}, "temperature", "x")).toBeUndefined();
  });
});

describe("deepMerge", () => {
  it("merges nested objects without mutating the inputs", () => {
    const base = { a: { x: 1, y: 2 }, b: 1 };
    const out = deepMerge(base, { a: { y: 3 }, c: 4 });
    expect(out).toEqual({ a: { x: 1, y: 3 }, b: 1, c: 4 });
    expect(base).toEqual({ a: { x: 1, y: 2 }, b: 1 });
  });
  it("replaces arrays instead of merging them", () => {
    expect(deepMerge({ l: [1, 2] }, { l: [3] })).toEqual({ l: [3] });
  });
});

describe("asUnits", () => {
  it("normalises a single object, an array and nothing", () => {
    expect(asUnits({ a: 1 })).toEqual([{ a: 1 }]);
    expect(asUnits([{ a: 1 }, null, 3, { b: 2 }])).toEqual([{ a: 1 }, { b: 2 }]);
    expect(asUnits(undefined)).toEqual([]);
  });
});

describe("formatHM / humanize", () => {
  it("formats durations", () => {
    expect(formatHM(1, 5)).toBe("1 h 05 min");
    expect(formatHM(0, 42)).toBe("42 min");
    expect(formatHM(undefined, undefined)).toBeUndefined();
  });
  it("humanizes API names", () => {
    expect(humanize("POWER_OFF")).toBe("Power off");
    expect(humanize("remoteControlEnabled")).toBe("Remote control enabled");
  });
});

describe("washerSummary", () => {
  it("shows the state, and the time left while a cycle is active", () => {
    const running = [{ runState: { currentState: "RUNNING" }, timer: { remainHour: 1, remainMinute: 12 } }];
    expect(washerSummary(running)).toBe("Running · 1 h 12 min left");
    expect(washerSummary([{ runState: { currentState: "POWER_OFF" }, timer: { remainMinute: 5 } }])).toBe("Power off");
  });
  it("is undefined for other devices", () => {
    expect(washerSummary({ operation: { airConOperationMode: "POWER_ON" } })).toBeUndefined();
    expect(washerSummary(undefined)).toBeUndefined();
  });
});

describe("buildReport", () => {
  it("removes identifiers at any depth and keeps the rest", () => {
    const report = JSON.parse(
      buildReport(
        { deviceType: "DEVICE_WASHER", modelName: "X" },
        [{ alias: "Home", location: { locationName: "MAIN", deviceId: "abc" } }],
        { homeId: "h", property: { ok: 1 } },
      ),
    );
    expect(report.state).toEqual([{ location: { locationName: "MAIN" } }]);
    expect(report.profile).toEqual({ property: { ok: 1 } });
    expect(report.deviceType).toBe("DEVICE_WASHER");
  });
});

describe("isSupportedType", () => {
  it("knows the supported device types", () => {
    expect(isSupportedType("DEVICE_AIR_CONDITIONER")).toBe(true);
    expect(isSupportedType("DEVICE_WASHER")).toBe(true);
    expect(isSupportedType("DEVICE_REFRIGERATOR")).toBe(false);
    expect(isSupportedType(undefined)).toBe(false);
  });
});

const timerProfile = (group: string, kind: "Stop" | "Start", writable = true) => ({
  property: {
    [group]: Object.fromEntries(
      [`relativeHourTo${kind}`, `relativeMinuteTo${kind}`].map((f) => [f, { mode: writable ? ["r", "w"] : ["r"] }]),
    ),
  },
});

describe("availableTimers", () => {
  it("lists only the timers the profile lets us write", () => {
    const profile = {
      property: { ...timerProfile("timer", "Stop").property, ...timerProfile("sleepTimer", "Stop").property },
    };
    expect(availableTimers(profile).map((t) => t.label)).toEqual(["Turn off in", "Sleep timer"]);
  });
  it("lists none for a read-only or missing profile", () => {
    expect(availableTimers(timerProfile("timer", "Stop", false))).toEqual([]);
    expect(availableTimers(null)).toEqual([]);
  });
});

describe("timerRemaining", () => {
  const def = { label: "Turn off in", group: "timer", kind: "Stop" } as const;
  it("shows the time left, or active when the device doesn't report it", () => {
    expect(timerRemaining({ timer: { relativeHourToStop: 2, relativeMinuteToStop: 5 } }, def)).toBe("2h 05min left");
    expect(timerRemaining({ timer: {} }, def)).toBe("active");
  });
});
