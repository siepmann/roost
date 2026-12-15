import { tr } from "./i18n";
import { TimerRow } from "./Timers";
import { availableTimers, type Obj } from "./util";
import "./detail.css";

/** Timer controls as a normal screen inside the app (opened from the detail screen). */
export function TimerScreen({
  name,
  state,
  profile,
  onBack,
  onControl,
}: {
  name: string;
  state: Obj | null;
  profile: Obj | null;
  onBack: () => void;
  onControl: (body: unknown, optimistic?: unknown) => void;
}) {
  const timers = availableTimers(profile);
  return (
    <div className="detail">
      <header className="d-header">
        <button className="icon-btn" onClick={onBack} aria-label={tr("common.back")}>
          ←
        </button>
        <h1>{tr("timer.title")}</h1>
        <span className="muted small">{name}</span>
      </header>
      {!state && <p className="muted center">{tr("common.loading")}</p>}
      {state && timers.length === 0 && <p className="muted center">{tr("timer.noTimers")}</p>}
      {state && timers.length > 0 && (
        <section className="card list">
          {timers.map((t) => (
            <TimerRow key={t.group + t.kind} {...t} state={state} onControl={onControl} />
          ))}
        </section>
      )}
    </div>
  );
}
