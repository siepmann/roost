import { useState } from "react";
import { PAT_URL, openExternal } from "./external";
import { REGIONS, type Region, type Settings as Cfg } from "./lg";
import { LANGUAGES, getLanguage, liveText, setLanguage, tr, type Key, type Lang } from "./i18n";
import "./detail.css";

const openPatSite = () => openExternal(PAT_URL);

interface Props {
  settings: Cfg;
  onSettings: (s: Cfg) => void;
  hasToken: boolean;
  patInput: string;
  onPatInput: (v: string) => void;
  onSavePat: () => void;
  onRemoveToken: () => void;
  liveWanted: boolean;
  liveStatus: string;
  lastEvent: string;
  onToggleLive: (on: boolean) => void;
  onReconnect: () => void;
  error: string;
  onAbout: () => void;
  onBack?: () => void;
}

export function Settings(p: Props) {
  const [confirming, setConfirming] = useState(false);
  // The switch shows what is really happening, not just what was asked for.
  const failed = p.liveWanted && p.liveStatus.startsWith("error");
  const live = p.liveWanted && !failed;

  return (
    <div className="detail">
      <header className="d-header">
        {p.onBack && (
          <button className="icon-btn" onClick={p.onBack} aria-label={tr("common.back")}>
            ←
          </button>
        )}
        <h1>{tr("settings.title")}</h1>
      </header>

      {p.error && <pre className="error">{p.error}</pre>}

      <section className="card list">
        <div className="row-toggle">
          <span>{tr("settings.language")}</span>
          <select className="mini-select" value={getLanguage()} onChange={(e) => setLanguage(e.target.value as Lang)}>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name}
              </option>
            ))}
          </select>
        </div>
        <div className="card-title" style={{ marginTop: "0.7rem" }}>
          {tr("settings.region")}
        </div>
        <div className="row-toggle">
          <span>{tr("settings.serverRegion")}</span>
          <select
            className="mini-select"
            value={p.settings.region}
            onChange={(e) => p.onSettings({ ...p.settings, region: e.target.value as Region })}
          >
            {Object.keys(REGIONS).map((k) => (
              <option key={k} value={k}>
                {tr(`region.${k}` as Key)}
              </option>
            ))}
          </select>
        </div>
        <div className="row-toggle">
          <span>
            {tr("settings.country")}
            <div className="muted small">{tr("settings.countryHint")}</div>
          </span>
          <input
            className="text-input"
            size={3}
            maxLength={2}
            value={p.settings.country}
            onChange={(e) => p.onSettings({ ...p.settings, country: e.target.value.toUpperCase() })}
          />
        </div>
      </section>

      <section className="card">
        <div className="card-title">{tr("settings.token")}</div>
        {p.hasToken ? (
          <>
            <p className="small muted" style={{ margin: "0 0 0.8rem" }}>
              {tr("settings.tokenSaved")}{" "}
              <button className="link-btn" onClick={openPatSite}>
                {tr("settings.lgTokenPage")}
              </button>
              .
            </p>
            {!confirming ? (
              <button className="chip danger" onClick={() => setConfirming(true)}>
                {tr("settings.removeToken")}
              </button>
            ) : (
              <span className="timer-ctl" style={{ justifyContent: "flex-start" }}>
                <span className="small">{tr("settings.removeConfirm")}</span>
                <button
                  className="chip danger"
                  onClick={() => {
                    setConfirming(false);
                    p.onRemoveToken();
                  }}
                >
                  {tr("settings.yesRemove")}
                </button>
                <button className="chip" onClick={() => setConfirming(false)}>
                  {tr("common.cancel")}
                </button>
              </span>
            )}
          </>
        ) : (
          <>
            <p className="small muted" style={{ margin: "0 0 0.8rem" }}>
              {tr("settings.noTokenHelp")}
            </p>
            <button className="chip" style={{ marginBottom: "0.8rem" }} onClick={openPatSite}>
              {tr("settings.openTokenPage")}
            </button>
            <div className="pat-row">
              <input
                className="text-input"
                type="password"
                placeholder={tr("settings.patPlaceholder")}
                value={p.patInput}
                onChange={(e) => p.onPatInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && p.onSavePat()}
              />
              <button className="chip active" disabled={!p.patInput.trim()} onClick={p.onSavePat}>
                {tr("settings.save")}
              </button>
            </div>
          </>
        )}
      </section>

      {p.hasToken && (
        <section className="card list">
          <div className="row-toggle">
            <span>
              {tr("settings.live")}
              <div className="muted small">
                {!p.liveWanted ? (
                  tr("common.off")
                ) : failed ? (
                  <span title={p.liveStatus}>{tr("settings.liveCouldntConnect")}</span>
                ) : (
                  tr("settings.liveStatus", { status: liveText(p.liveStatus) })
                )}
                {p.liveWanted && p.lastEvent && ` · ${tr("settings.lastEvent", { time: p.lastEvent })}`}
              </div>
            </span>
            <button
              role="switch"
              aria-checked={live}
              className={`switch ${live ? "on" : ""}`}
              // Off while it failed to connect: tapping it reconnects (new registration) instead of toggling.
              onClick={() => (failed ? p.onReconnect() : p.onToggleLive(!p.liveWanted))}
            >
              <span className="knob" />
            </button>
          </div>
          {failed && (
            <button className="chip" onClick={p.onReconnect}>
              {tr("settings.reconnect")}
            </button>
          )}
        </section>
      )}

      <section className="card list">
        <div className="row-toggle">
          <span>{tr("settings.about")}</span>
          <button className="chip" onClick={p.onAbout}>
            {tr("common.open")}
          </button>
        </div>
      </section>

      <p className="muted small center">{tr("settings.disclaimer")}</p>
    </div>
  );
}
