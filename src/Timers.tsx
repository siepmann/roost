import { useState } from "react";
import { tr } from "./i18n";
import { asObj, type Obj } from "./util";

const MINUTES = [0, 15, 30, 45];

/** One relative timer: shows the running countdown with Cancel, or lets you pick h/min and Set. */
export function TimerRow({
  label,
  group,
  kind,
  state,
  onControl,
}: {
  label: string;
  group: string;
  kind: "Stop" | "Start";
  state: Obj;
  onControl: (body: unknown, optimistic?: unknown) => void;
}) {
  const g = asObj(state[group]);
  const flag = `relative${kind}Timer`;
  const hourKey = `relativeHourTo${kind}`;
  const minKey = `relativeMinuteTo${kind}`;
  const active = g[flag] === "SET";
  const [h, setH] = useState(1);
  const [m, setM] = useState(0);

  const remaining =
    typeof g[hourKey] === "number" || typeof g[minKey] === "number"
      ? tr("timer.left", { time: `${Number(g[hourKey] ?? 0)}h ${String(Number(g[minKey] ?? 0)).padStart(2, "0")}min` })
      : tr("common.active");

  return (
    <div className="row-toggle timer-row">
      <span>{label}</span>
      {active ? (
        <span className="timer-ctl">
          <span className="muted small">{remaining}</span>
          <button className="chip" onClick={() => onControl({ [group]: { [flag]: "UNSET" } })}>
            {tr("common.cancel")}
          </button>
        </span>
      ) : (
        <span className="timer-ctl">
          <select
            className="mini-select"
            value={h}
            onChange={(e) => setH(Number(e.target.value))}
            aria-label={tr("timer.hours")}
          >
            {Array.from({ length: 24 }, (_, i) => (
              <option key={i} value={i}>
                {i} h
              </option>
            ))}
          </select>
          <select
            className="mini-select"
            value={m}
            onChange={(e) => setM(Number(e.target.value))}
            aria-label={tr("timer.minutes")}
          >
            {MINUTES.map((v) => (
              <option key={v} value={v}>
                {String(v).padStart(2, "0")} min
              </option>
            ))}
          </select>
          <button
            className="chip active"
            disabled={h === 0 && m === 0}
            onClick={() =>
              onControl(
                { [group]: { [hourKey]: h, [minKey]: m } },
                { [group]: { [hourKey]: h, [minKey]: m, [flag]: "SET" } },
              )
            }
          >
            {tr("timer.set")}
          </button>
        </span>
      )}
    </div>
  );
}
