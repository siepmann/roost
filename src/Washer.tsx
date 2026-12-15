import { fieldLabel, humanize, tr, term } from "./i18n";
import { asObj, asUnits, formatHM, type Obj } from "./util";

// Read-only: the API's washer commands (start, stop, power off, wake up) did not work on a real washer,
// so this panel only shows what the machine reports. Any field it doesn't know is listed under Details.
const ACTIVE = new Set(["RUNNING", "RINSING", "SPINNING", "DRYING", "DETECTING", "RESERVE_RUNNING"]);
const HANDLED = new Set([
  "location.locationName",
  "runState.currentState",
  "remoteControlEnable.remoteControlEnabled",
  "timer.remainHour",
  "timer.remainMinute",
  // shown as one hh:mm row each (see `clock`)
  "timer.relativeHourToStop",
  "timer.relativeMinuteToStop",
  "timer.totalHour",
  "timer.totalMinute",
]);

const pad = (n: number) => String(n).padStart(2, "0");
/** "hh:mm" from separate hour and minute fields; undefined when neither is a number. */
const clock = (h: unknown, m: unknown) =>
  typeof h === "number" || typeof m === "number" ? `${pad(Number(h) || 0)}:${pad(Number(m) || 0)}` : undefined;

function leaves(o: Obj, prefix: string[] = []): [string[], unknown][] {
  return Object.entries(o).flatMap(([k, v]) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? leaves(v as Obj, [...prefix, k])
      : [[[...prefix, k], v] as [string[], unknown]],
  );
}
const show = (v: unknown) =>
  typeof v === "boolean"
    ? v
      ? tr("common.yes")
      : tr("common.no")
    : typeof v === "string"
      ? term(v)
      : Array.isArray(v)
        ? v.join(", ")
        : String(v);

export function WasherPanel({ state }: { state: unknown }) {
  const units = asUnits(state);
  if (units.length === 0) return <p className="muted center">{tr("common.noState")}</p>;

  return (
    <>
      {units.map((u, i) => {
        const loc = asObj(u.location).locationName;
        const run = asObj(u.runState).currentState;
        const t = asObj(u.timer);
        const left = formatHM(t.remainHour, t.remainMinute);
        const label = typeof run === "string" ? run : undefined;
        const active = typeof run === "string" && ACTIVE.has(run);
        const delayed = clock(t.relativeHourToStop, t.relativeMinuteToStop);
        const total = clock(t.totalHour, t.totalMinute);
        const rows: [string, string][] = [
          ...(delayed ? ([[tr("washer.delayedEnd"), delayed]] as [string, string][]) : []),
          ...(total ? ([[tr("washer.totalTime"), total]] as [string, string][]) : []),
          ...leaves(u)
            .filter(([p]) => !HANDLED.has(p.join(".")))
            .map(([p, v]): [string, string] => [fieldLabel(p[p.length - 1]), show(v)]),
        ];
        const key = `${i}`;

        return (
          <div key={key}>
            <section className="card hero">
              <div>
                <div className="muted small">
                  {units.length > 1 || (typeof loc === "string" && loc !== "MAIN")
                    ? humanize(String(loc ?? `Unit ${i + 1}`))
                    : tr("washer.status")}
                </div>
                <div className="big-status">{label ? term(label) : tr("common.unknown")}</div>
                {active && left && <div className="pill">{tr("timer.left", { time: left })}</div>}
              </div>
              <span className={`status-dot ${active ? "active" : run === "ERROR" ? "error" : ""}`} />
            </section>

            {rows.length > 0 && (
              <section className="card">
                <div className="card-title">{tr("washer.details")}</div>
                {rows.map(([label, value]) => (
                  <div className="kv" key={label}>
                    <span className="muted">{label}</span>
                    <span>{value}</span>
                  </div>
                ))}
              </section>
            )}
          </div>
        );
      })}
    </>
  );
}
