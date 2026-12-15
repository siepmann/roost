import { humanize, tr, term } from "./i18n";
export type Obj = Record<string, unknown>;
export interface Temp {
  mode?: string;
  target?: number;
  min?: number;
  max?: number;
  unit?: string;
}

/** Target temperature info present in a (possibly partial) state; only defined fields are returned. */
export function tempFromState(st: Obj): Temp {
  const t = asObj(st.temperature);
  const out: Temp = {};
  const mode = asObj(st.airConJobMode).currentJobMode;
  if (typeof mode === "string") out.mode = mode;
  if (typeof t.targetTemperature === "number") out.target = t.targetTemperature;
  if (typeof t.minTargetTemperature === "number") out.min = t.minTargetTemperature;
  if (typeof t.maxTargetTemperature === "number") out.max = t.maxTargetTemperature;
  if (typeof t.unit === "string") out.unit = t.unit;
  return out;
}

/** On/off from `operation.*OperationMode`; undefined when the state doesn't say. */
export function powerFromState(st: Obj): boolean | undefined {
  const op = asObj(st.operation);
  // Air conditioners also report airCleanOperationMode (ON/OFF): that is not the main power.
  const key =
    "airConOperationMode" in op
      ? "airConOperationMode"
      : Object.keys(op).find((k) => k.endsWith("OperationMode") && k !== "airCleanOperationMode");
  if (!key || typeof op[key] !== "string") return undefined;
  return op[key] !== "POWER_OFF";
}

export function deepMerge(base: Obj, patch: Obj): Obj {
  const out: Obj = { ...base };
  for (const [k, v] of Object.entries(patch)) {
    const cur = out[k];
    out[k] =
      v && typeof v === "object" && !Array.isArray(v) && cur && typeof cur === "object" && !Array.isArray(cur)
        ? deepMerge(cur as Obj, v as Obj)
        : v;
  }
  return out;
}
export const asObj = (v: unknown): Obj => (v && typeof v === "object" ? (v as Obj) : {});

export interface FlowField {
  name: string;
  options: (string | number)[];
}

/** Writable `airFlow` fields declared by the device profile (enum lists and numeric ranges). */
export function airFlowFields(profile: Obj | null): FlowField[] {
  const props = asObj(asObj(profile?.property).airFlow);
  const out: FlowField[] = [];
  for (const [name, raw] of Object.entries(props)) {
    const f = asObj(raw);
    const writable = Array.isArray(f.mode) ? f.mode.includes("w") : String(f.mode).includes("w");
    if (!writable) continue;
    const w = asObj(f.value).w;
    if (f.type === "enum" && Array.isArray(w)) {
      out.push({ name, options: w as string[] });
    } else if (f.type === "range") {
      const { min, max, step } = asObj(w) as { min?: number; max?: number; step?: number };
      if (typeof min === "number" && typeof max === "number") {
        const options: number[] = [];
        for (let v = min; v <= max && options.length < 200; v += step || 1) options.push(v);
        out.push({ name, options });
      }
    }
  }
  return out;
}

/** Writable enum values from the device profile: property.<group>.<field>.value.w */
export function writableValues(profile: Obj | null, group: string, field: string, fallback: string[]) {
  const w = asObj(asObj(asObj(asObj(profile?.property)[group])[field]).value).w;
  return Array.isArray(w) && w.length > 0 ? (w as string[]) : fallback;
}

/** True when the device profile marks property.<group>.<field> as writable. */
export function isWritable(profile: Obj | null, group: string, field: string): boolean {
  const mode = asObj(asObj(asObj(profile?.property)[group])[field]).mode;
  return Array.isArray(mode) ? mode.includes("w") : typeof mode === "string" && mode.includes("w");
}

export interface ExtraField {
  group: string;
  field: string;
  kind: "enum" | "boolean";
  options: string[];
}

// Properties the detail screen already controls with dedicated widgets, or that need richer UI.
const HANDLED = new Set([
  "operation.*",
  "temperature.*",
  "airConJobMode.currentJobMode",
  "airFlow.windStep",
  "airFlow.windStrength",
  "airFlow.windStrengthDetail",
  "windDirection.rotateUpDown",
  "display.light",
  "timer.*",
  "sleepTimer.*",
  "temperatureInUnits.*",
]);

/** Every other writable enum/boolean property declared by the device profile. */
export function extraFields(profile: Obj | null): ExtraField[] {
  const out: ExtraField[] = [];
  for (const [group, props] of Object.entries(asObj(profile?.property))) {
    for (const [field, raw] of Object.entries(asObj(props))) {
      if (HANDLED.has(`${group}.*`) || HANDLED.has(`${group}.${field}`)) continue;
      const f = asObj(raw);
      if (!isWritable(profile, group, field)) continue;
      const w = asObj(f.value).w;
      if (f.type === "boolean") out.push({ group, field, kind: "boolean", options: [] });
      else if (f.type === "enum" && Array.isArray(w) && w.length > 0)
        out.push({ group, field, kind: "enum", options: w as string[] });
    }
  }
  return out;
}

export { humanize };

/** Writable numeric range {min,max} of property.<group>.<field>, if the profile declares one. */
export function rangeOf(profile: Obj | null, group: string, field: string): { min: number; max: number } | undefined {
  const w = asObj(asObj(asObj(asObj(asObj(profile?.property)[group])[field]).value).w);
  return typeof w.min === "number" && typeof w.max === "number" ? { min: w.min, max: w.max } : undefined;
}

/**
 * Which `temperature` field to write for the current mode (LG device profile, Air Conditioner):
 * COOL and AIR_DRY -> coolTargetTemperature, HEAT -> heatTargetTemperature, AUTO -> autoTargetTemperature.
 * FAN can't be controlled, and neither can a powered-off unit (checked by the caller).
 * With a profile, falls back to targetTemperature if the mode-specific field isn't writable.
 */
export function tempFieldFor(profile: Obj | null, mode: string | undefined): string | undefined {
  if (mode === "FAN") return undefined;
  const byMode =
    mode === "HEAT"
      ? "heatTargetTemperature"
      : mode === "AUTO"
        ? "autoTargetTemperature"
        : mode === "COOL" || mode === "AIR_DRY"
          ? "coolTargetTemperature"
          : undefined;
  if (!profile) return byMode;
  if (byMode && isWritable(profile, "temperature", byMode)) return byMode;
  return isWritable(profile, "temperature", "targetTemperature") ? "targetTemperature" : undefined;
}

/** Washers (and towers) may answer with one object per unit (`location`); normalise to a list. */
export function asUnits(v: unknown): Obj[] {
  const list = Array.isArray(v) ? v : v ? [v] : [];
  return list.filter((x) => x && typeof x === "object") as Obj[];
}

const hm = (h: unknown, m: unknown): string | undefined => {
  if (typeof h !== "number" && typeof m !== "number") return undefined;
  const hh = typeof h === "number" ? h : 0;
  const mm = typeof m === "number" ? m : 0;
  return hh > 0 ? `${hh} h ${String(mm).padStart(2, "0")} min` : `${mm} min`;
};
export { hm as formatHM };

/** Short "Running · 1 h 20 min left" text for a washer state; undefined for other devices. */
export function washerSummary(st: unknown): string | undefined {
  const u = asUnits(st)[0];
  if (!u) return undefined;
  const op = asObj(u.operation);
  if (!("washerOperationMode" in op) && !("currentState" in asObj(u.runState))) return undefined;
  if ("airConOperationMode" in op) return undefined;
  const run = asObj(u.runState).currentState;
  const mode = op.washerOperationMode;
  const label = term(String(typeof run === "string" ? run : (mode ?? "")));
  const t = asObj(u.timer);
  const left =
    run === "RUNNING" || run === "RINSING" || run === "SPINNING" ? hm(t.remainHour, t.remainMinute) : undefined;
  return left ? `${label} · ${tr("timer.left", { time: left })}` : label;
}

// Keys that identify the user, their home or their network; removed from shared reports.
const PRIVATE_KEYS = new Set([
  "deviceId",
  "alias",
  "groupId",
  "groupName",
  "placeId",
  "placeName",
  "homeId",
  "homeName",
  "macAddress",
  "serialNumber",
  "ssid",
  "ipAddress",
]);
function scrub(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(scrub);
  if (v && typeof v === "object") {
    return Object.fromEntries(
      Object.entries(v as Obj)
        .filter(([k]) => !PRIVATE_KEYS.has(k))
        .map(([k, x]) => [k, scrub(x)]),
    );
  }
  return v;
}

/** The text a user pastes into a "Device report" issue: type, model, state and profile, without identifiers. */
export function buildReport(
  info: { deviceType?: string; modelName?: string },
  state: unknown,
  profile: unknown,
): string {
  return JSON.stringify(
    {
      deviceType: info.deviceType ?? null,
      modelName: info.modelName ?? null,
      source: "Captured with Roost",
      state: scrub(state),
      profile: scrub(profile),
    },
    null,
    2,
  );
}

/** Device types that have a dedicated screen. Add a type here when you add its panel (see CONTRIBUTING.md). */
export const SUPPORTED_TYPES = ["DEVICE_AIR_CONDITIONER", "DEVICE_WASHER"];
export const isSupportedType = (t?: string) => SUPPORTED_TYPES.includes(t ?? "");

export interface TimerDef {
  label: string;
  group: "timer" | "sleepTimer";
  kind: "Stop" | "Start";
}

/** Relative timers the device profile lets us write: turn off in…, turn on in…, sleep timer. */
export function availableTimers(profile: Obj | null): TimerDef[] {
  const all: TimerDef[] = [
    { label: tr("timer.turnOffIn"), group: "timer", kind: "Stop" },
    { label: tr("timer.turnOnIn"), group: "timer", kind: "Start" },
    { label: tr("timer.sleep"), group: "sleepTimer", kind: "Stop" },
  ];
  return all.filter(
    (t) =>
      isWritable(profile, t.group, `relativeHourTo${t.kind}`) &&
      isWritable(profile, t.group, `relativeMinuteTo${t.kind}`),
  );
}

/** "2h 30min left" from the state, or "active" when the device doesn't report the remaining time. */
export function timerRemaining(state: Obj, t: TimerDef): string {
  const g = asObj(state[t.group]);
  const h = g[`relativeHourTo${t.kind}`];
  const m = g[`relativeMinuteTo${t.kind}`];
  return typeof h === "number" || typeof m === "number"
    ? tr("timer.left", { time: `${Number(h ?? 0)}h ${String(Number(m ?? 0)).padStart(2, "0")}min` })
    : tr("common.active");
}
