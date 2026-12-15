import { PowerIcon } from "./PowerIcon";
import { LockOverlay } from "./Overlay";
import type { Device } from "./lg";
import { liveText, tr } from "./i18n";
import { tempFieldFor, type Temp } from "./util";

interface Props {
  devices: Device[];
  power: Record<string, boolean | undefined>;
  temps: Record<string, Temp>;
  summary: Record<string, string>;
  locked: boolean;
  busy: boolean;
  error: string;
  live: string;
  liveWanted: boolean;
  onSettings: () => void;
  onRetry: () => void;
  onSelect: (d: Device) => void;
  onTogglePower: (d: Device) => void;
  onChangeTemp: (d: Device, delta: number) => void;
}

const deviceName = (d: Device) => d.deviceInfo.alias ?? d.deviceInfo.modelName ?? tr("common.device");

function GearIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </svg>
  );
}

/** The device list: one row per appliance, with power and temperature shortcuts for air conditioners. */
export function Home(p: Props) {
  return (
    <main className="home">
      <LockOverlay locked={p.locked} />
      <header className="top">
        <h1>Roost</h1>
        <span className="top-right">
          {p.liveWanted && (
            <span
              className={`live ${p.live === "connected" ? "on" : ""}`}
              title={
                p.live.startsWith("error") ? tr("home.liveFailed") : tr("home.liveStatus", { status: liveText(p.live) })
              }
            >
              <i />
            </span>
          )}
          <button
            className="icon-btn gear"
            onClick={p.onSettings}
            aria-label={tr("home.settings")}
            title={tr("home.settings")}
          >
            <GearIcon />
          </button>
        </span>
      </header>

      {p.error && (
        <div className="home-error">
          <pre className="error">{p.error}</pre>
          <button className="chip" onClick={p.onRetry}>
            {tr("home.tryAgain")}
          </button>
        </div>
      )}
      {p.busy && p.devices.length === 0 && !p.error && <p className="note">{tr("home.loadingDevices")}</p>}

      <ul className="devices">
        {p.devices.map((d) => {
          const id = d.deviceId;
          const on = p.power[id];
          const t = p.temps[id];
          const canSetTemp = tempFieldFor(null, t?.mode) !== undefined;
          return (
            <li key={id} onClick={() => p.onSelect(d)}>
              <span className="row-main">
                <button
                  className={`list-power ${on ? "on" : ""}`}
                  aria-label={on ? tr("home.turnOff") : tr("home.turnOn")}
                  aria-pressed={on === true}
                  disabled={on === undefined || d.deviceInfo.deviceType !== "DEVICE_AIR_CONDITIONER"}
                  title={on === undefined ? tr("common.unknown") : on ? tr("home.turnOff") : tr("home.turnOn")}
                  onClick={(e) => {
                    e.stopPropagation();
                    p.onTogglePower(d);
                  }}
                >
                  <PowerIcon size={18} />
                </button>
                <strong>{deviceName(d)}</strong>
              </span>
              {p.summary[id] && <span className="row-summary">{p.summary[id]}</span>}
              {on && t?.target !== undefined && (
                <span className="row-temp" onClick={(e) => e.stopPropagation()}>
                  <button disabled={!canSetTemp || t.target <= (t.min ?? 18)} onClick={() => p.onChangeTemp(d, -1)}>
                    −
                  </button>
                  <span className="temp-value">
                    {t.target}°{t.unit ?? "C"}
                  </span>
                  <button disabled={!canSetTemp || t.target >= (t.max ?? 30)} onClick={() => p.onChangeTemp(d, 1)}>
                    +
                  </button>
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
