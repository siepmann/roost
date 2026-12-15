import { useRef, useState } from "react";
import {
  airFlowFields,
  asObj,
  availableTimers,
  extraFields,
  isWritable,
  rangeOf,
  tempFieldFor,
  timerRemaining,
  writableValues,
  type Obj,
} from "./util";
import { fieldLabel, tr, term } from "./i18n";
import { PowerIcon } from "./PowerIcon";
import { Toggle } from "./Toggle";

const MODE_COLOR: Record<string, string> = {
  COOL: "#4aa3ff",
  HEAT: "#ff8a4a",
  AIR_DRY: "#34c6b8",
  FAN: "#8b9bff",
  AUTO: "#58c878",
  AIR_CLEAN: "#58c878",
};
const FALLBACK_MODES = ["COOL", "HEAT", "AIR_DRY", "FAN", "AUTO"];
/** The profile lists modes in a different order per model; show them in one fixed order (unknown ones last). */
const sortModes = (modes: string[]) => {
  const rank = (m: string) => {
    const i = FALLBACK_MODES.indexOf(m);
    return i < 0 ? FALLBACK_MODES.length : i;
  };
  return [...modes].sort((a, b) => rank(a) - rank(b));
};
const FALLBACK_FAN = ["LOW", "MID", "HIGH", "AUTO"];

export function AcPanel({
  state,
  profile,
  onControl,
  onOpenTimer,
}: {
  state: Obj;
  profile: Obj | null;
  onControl: (body: unknown, optimistic?: unknown) => void;
  onOpenTimer: () => void;
}) {
  const op = asObj(state.operation);
  const jobMode = asObj(state.airConJobMode);
  const temp = asObj(state.temperature);
  const flow = asObj(state.airFlow);
  const windDir = asObj(state.windDirection);
  const display = asObj(state.display);

  const isOn = op.airConOperationMode === "POWER_ON";
  const mode = typeof jobMode.currentJobMode === "string" ? jobMode.currentJobMode : "";
  const unit = typeof temp.unit === "string" ? temp.unit : "C";
  const current = typeof temp.currentTemperature === "number" ? temp.currentTemperature : undefined;
  const target = typeof temp.targetTemperature === "number" ? temp.targetTemperature : undefined;
  // The field to write depends on the mode; FAN mode and a powered-off unit can't change temperature.
  const tempField = tempFieldFor(profile, mode);
  const range = tempField ? rangeOf(profile, "temperature", tempField) : undefined;
  const min = range?.min ?? (typeof temp.minTargetTemperature === "number" ? temp.minTargetTemperature : 18);
  const max = range?.max ?? (typeof temp.maxTargetTemperature === "number" ? temp.maxTargetTemperature : 30);
  const tempEnabled = isOn && tempField !== undefined;
  const accent = isOn ? (MODE_COLOR[mode] ?? "#4aa3ff") : "#8b8f98";

  // Target temperature: update the screen immediately, send once the user pauses.
  // `edit` is only valid while the device still reports the value it was based on; once the device
  // confirms (or changes) the target, the screen follows the device again.
  const [edit, setEdit] = useState<{ from: number | undefined; value: number } | null>(null);
  const draft = edit && edit.from === target ? edit.value : target;
  const timer = useRef<number | undefined>(undefined);
  const setTarget = (v: number) => {
    const c = Math.min(max, Math.max(min, v));
    if (!tempEnabled) return;
    setEdit({ from: target, value: c });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(
      () =>
        onControl(
          { temperature: { [tempField ?? "targetTemperature"]: c, unit } },
          { temperature: { targetTemperature: c } }, // the state always reports it as targetTemperature
        ),
      500,
    );
  };

  const modes = sortModes(writableValues(profile, "airConJobMode", "currentJobMode", FALLBACK_MODES));

  // windStep is the real speed scale (1..N); windStrength is only a fallback.
  const fields = airFlowFields(profile);
  const stepField = fields.find((f) => f.name === "windStep");
  const fanField =
    stepField ??
    fields.find((f) => f.name === "windStrength") ??
    (profile ? undefined : { name: "windStrength", options: FALLBACK_FAN });
  const fanValue = fanField ? flow[fanField.name] : undefined;
  const fanIdx = fanField ? fanField.options.findIndex((o) => o === fanValue) : -1;
  const setFan = (i: number) => {
    if (!fanField || i < 0 || i >= fanField.options.length) return;
    onControl({ airFlow: { [fanField.name]: fanField.options[i] } });
  };

  const canSwing = isWritable(profile, "windDirection", "rotateUpDown") && typeof windDir.rotateUpDown === "boolean";
  const canLight = isWritable(profile, "display", "light") && typeof display.light === "string";

  const extras = extraFields(profile);

  const timers = availableTimers(profile);
  const activeTimers = timers.filter((t) => asObj(state[t.group])[`relative${t.kind}Timer`] === "SET");

  return (
    <div style={{ ["--accent" as string]: accent }}>
      <section className="card hero">
        <div>
          <div className="muted small">{tr("ac.roomTemp")}</div>
          <div className="big">
            {current !== undefined ? current : "–"}
            <span className="deg">°{unit}</span>
          </div>
          <div className="pill">{isOn ? tr("ac.modeOn", { mode: term(mode) }) : tr("common.off")}</div>
        </div>
        <button
          className={`power ${isOn ? "on" : ""}`}
          aria-label={isOn ? tr("home.turnOff") : tr("home.turnOn")}
          onClick={() => onControl({ operation: { airConOperationMode: isOn ? "POWER_OFF" : "POWER_ON" } })}
        >
          <PowerIcon />
        </button>
      </section>

      {draft !== undefined && (
        <section className={`card ${tempEnabled ? "" : "dim"}`}>
          <div className="card-title">
            {tr("ac.targetTemp")}
            {!tempEnabled && (
              <span className="muted small">
                {" "}
                · {!isOn ? tr("ac.turnOnToChange") : tr("ac.notInMode", { mode: term(mode) })}
              </span>
            )}
          </div>
          <div className="stepper">
            <button
              className="round"
              disabled={!tempEnabled || draft <= min}
              onClick={() => setTarget(draft - 1)}
              aria-label={tr("ac.lower")}
            >
              −
            </button>
            <div className="target">
              {draft}
              <span className="deg">°{unit}</span>
            </div>
            <button
              className="round"
              disabled={!tempEnabled || draft >= max}
              onClick={() => setTarget(draft + 1)}
              aria-label={tr("ac.raise")}
            >
              +
            </button>
          </div>
          <input
            className="slider"
            type="range"
            min={min}
            max={max}
            step={1}
            value={draft}
            disabled={!tempEnabled}
            style={{ ["--pct" as string]: `${((draft - min) / Math.max(1, max - min)) * 100}%` }}
            onChange={(e) => setTarget(Number(e.target.value))}
            aria-label={tr("ac.targetTemp")}
          />
          <div className="range-labels">
            <span>{min}°</span>
            <span>{max}°</span>
          </div>
        </section>
      )}

      <section className={`card ${isOn ? "" : "dim"}`}>
        <div className="card-title">{tr("ac.mode")}</div>
        <div className="chips">
          {modes.map((m) => (
            <button
              key={m}
              className={`chip ${m === mode ? "active" : ""}`}
              onClick={() => onControl({ airConJobMode: { currentJobMode: m } })}
            >
              {term(m)}
            </button>
          ))}
        </div>
      </section>

      {fanField && (
        <section className={`card ${isOn ? "" : "dim"}`}>
          <div className="card-title">{tr("ac.fanSpeed")}</div>
          {typeof fanField.options[0] === "number" ? (
            <>
              <div className="fan">
                <button
                  className="round sm"
                  disabled={fanIdx <= 0}
                  onClick={() => setFan(fanIdx - 1)}
                  aria-label={tr("ac.slower")}
                >
                  ‹
                </button>
                <div className="bars">
                  {fanField.options.map((o, i) => (
                    <button
                      key={String(o)}
                      className={`bar ${i <= fanIdx ? "on" : ""}`}
                      style={{ height: 16 + i * (28 / Math.max(1, fanField.options.length - 1)) }}
                      onClick={() => setFan(i)}
                      aria-label={tr("ac.levelN", { n: o })}
                    />
                  ))}
                </div>
                <button
                  className="round sm"
                  disabled={fanIdx < 0 || fanIdx >= fanField.options.length - 1}
                  onClick={() => setFan(fanIdx + 1)}
                  aria-label={tr("ac.faster")}
                >
                  ›
                </button>
              </div>
              <div className="center muted small">{fanIdx >= 0 ? tr("ac.levelN", { n: String(fanValue) }) : "—"}</div>
            </>
          ) : (
            <div className="chips">
              {fanField.options.map((o, i) => (
                <button key={String(o)} className={`chip ${i === fanIdx ? "active" : ""}`} onClick={() => setFan(i)}>
                  {term(String(o))}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {(canSwing || canLight) && (
        <section className="card list">
          {canSwing && (
            <Toggle
              label={tr("ac.swing")}
              on={windDir.rotateUpDown === true}
              onChange={(v) => onControl({ windDirection: { rotateUpDown: v } })}
            />
          )}
          {canLight && (
            <Toggle
              label={tr("ac.displayLight")}
              on={display.light !== "OFF"}
              onChange={(v) => onControl({ display: { light: v ? "ON" : "OFF" } })}
            />
          )}
        </section>
      )}
      {timers.length > 0 && (
        <section className="card list">
          <div className="row-toggle">
            <span>
              {tr("ac.timer")}
              {activeTimers.length > 0 && (
                <div className="muted small">
                  {activeTimers.map((t) => `${t.label} ${timerRemaining(state, t)}`).join(" · ")}
                </div>
              )}
            </span>
            <button className="chip" onClick={onOpenTimer}>
              {tr("common.open")}
            </button>
          </div>
        </section>
      )}

      {extras.length > 0 && (
        <section className="card list">
          <div className="card-title" style={{ marginTop: "0.7rem" }}>
            {tr("ac.otherSettings")}
          </div>
          {extras.map((x) => {
            const value = asObj(state[x.group])[x.field];
            const label = fieldLabel(x.field);
            return x.kind === "boolean" ? (
              <Toggle
                key={`${x.group}.${x.field}`}
                label={label}
                on={value === true}
                onChange={(v) => onControl({ [x.group]: { [x.field]: v } })}
              />
            ) : (
              <div className="row-toggle" key={`${x.group}.${x.field}`}>
                <span>{label}</span>
                <select
                  className="mini-select"
                  value={String(value ?? "")}
                  onChange={(e) => onControl({ [x.group]: { [x.field]: e.target.value } })}
                >
                  {!x.options.includes(String(value)) && <option value="">—</option>}
                  {x.options.map((o) => (
                    <option key={o} value={o}>
                      {term(o)}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
