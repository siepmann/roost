import { useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { getProfile, getState, listDevices, resetClientId, type Device, type Settings as Cfg } from "./lg";
import { About } from "./About";
import { Detail } from "./Detail";
import { Home } from "./Home";
import { tr, timeOfDay, useLanguage } from "./i18n";
import { LockOverlay } from "./Overlay";
import { Settings } from "./Settings";
import { TimerScreen } from "./TimerScreen";
import { loadSettings, saveSettings } from "./settings-store";
import { useControl } from "./useControl";
import { useLive } from "./useLive";
import {
  asUnits,
  deepMerge,
  powerFromState,
  tempFieldFor,
  tempFromState,
  washerSummary,
  type Obj,
  type Temp,
} from "./util";
import "./App.css";

const deviceName = (d: Device) => d.deviceInfo.alias ?? d.deviceInfo.modelName ?? tr("common.device");

export default function App() {
  const lang = useLanguage(); // re-renders the whole tree when the language changes
  const [settings, setSettings] = useState<Cfg>(loadSettings);
  const [pat, setPat] = useState<string | null>(null);
  const [patInput, setPatInput] = useState("");
  const [patLoaded, setPatLoaded] = useState(false);
  const [devices, setDevices] = useState<Device[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showTimer, setShowTimer] = useState(false);
  const [showAbout, setShowAbout] = useState(false);

  // What the list shows for each device, kept up to date from reads, commands and live events.
  const [power, setPower] = useState<Record<string, boolean | undefined>>({});
  const [temps, setTemps] = useState<Record<string, Temp>>({});
  const [washers, setWashers] = useState<Record<string, Obj>>({}); // raw washer states; texts are built at render time

  // The open device.
  const [selected, setSelected] = useState<Device | null>(null);
  const [state, setState] = useState<Obj | null>(null);
  const [stateBusy, setStateBusy] = useState(false);
  const [profile, setProfile] = useState<Obj | null>(null);
  const [lastEvent, setLastEvent] = useState("");

  const selectedRef = useRef<Device | null>(null);
  const devicesRef = useRef<Device[]>([]);
  const lastRefresh = useRef(0);

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  function applyToList(id: string, raw: Obj) {
    const st = asUnits(raw)[0] ?? raw;
    if (washerSummary(raw) !== undefined) setWashers((prev) => ({ ...prev, [id]: raw }));
    const p = powerFromState(st);
    if (p !== undefined) setPower((prev) => ({ ...prev, [id]: p }));
    const t = tempFromState(st);
    if (Object.keys(t).length > 0) setTemps((prev) => ({ ...prev, [id]: { ...prev[id], ...t } }));
  }

  const control = useControl({
    pat,
    settings,
    setError,
    onFresh: (id, st) => {
      applyToList(id, st);
      if (selectedRef.current?.deviceId === id) setState(st);
    },
  });

  const live = useLive({
    pat,
    settings,
    devicesRef,
    clearError: () => setError(""),
    onReport: (id, report) => {
      if (id === control.lockedId.current) return; // the verification read will show it
      applyToList(id, report);
      if (id === selectedRef.current?.deviceId) {
        setState((prev) => (prev ? deepMerge(prev, report) : prev));
        setLastEvent(timeOfDay());
      }
    },
  });

  useEffect(() => {
    invoke<string | null>("load_pat")
      .then(setPat)
      .catch((e) => setError(String(e)))
      .finally(() => setPatLoaded(true));
  }, []);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    document.documentElement.lang = lang;
    // The tray menu is native: tell the backend its new labels.
    invoke("set_tray_labels", { open: tr("tray.open"), quit: tr("tray.quit") }).catch(() => {});
  }, [lang]);

  async function refresh(token = pat) {
    if (!token) return;
    lastRefresh.current = Date.now();
    setBusy(true);
    setError("");
    try {
      const list = await listDevices(token, settings);
      devicesRef.current = list;
      setDevices(list);
      void Promise.allSettled(
        list.map(async (d) => {
          applyToList(d.deviceId, await getState(token, settings, d.deviceId));
        }),
      );
      live.startIfWanted(token);
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads the devices once a token is available
    if (pat) void refresh(pat);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pat]);

  // Changing region/country: reload devices and re-issue the live connection for the new region.
  const firstSettings = useRef(true);
  useEffect(() => {
    if (firstSettings.current) {
      firstSettings.current = false;
      return;
    }
    if (!pat || settings.country.length !== 2) return;
    const t = window.setTimeout(async () => {
      await refresh();
      await live.restartIfWanted();
    }, 800);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.region, settings.country]);

  // Keep the list fresh without a button: reload when the window regains focus.
  const refreshRef = useRef(refresh);
  useEffect(() => {
    refreshRef.current = refresh;
  });
  useEffect(() => {
    const onFocus = () => {
      if (Date.now() - lastRefresh.current > 30_000) void refreshRef.current();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  async function selectDevice(d: Device) {
    if (!pat) return;
    setSelected(d);
    setState(null);
    setProfile(null);
    setError("");
    setStateBusy(true);
    // The profile drives the controls and is part of the report for unsupported device types.
    getProfile(pat, settings, d.deviceId)
      .then(setProfile)
      .catch(() => setProfile(null));
    try {
      const st = await getState(pat, settings, d.deviceId);
      applyToList(d.deviceId, st);
      setState(st);
    } catch (e) {
      setError(String(e));
    } finally {
      setStateBusy(false);
    }
  }

  const sendControl = (body: unknown, expected: unknown = body) => {
    if (selected) void control.runControl(selected.deviceId, body, expected);
  };

  // List shortcut: like the detail screen, the new value shows at once and is sent once the user pauses.
  // An edit only counts while the device still reports the value it was based on.
  const [tempEdits, setTempEdits] = useState<Record<string, { from: number | undefined; value: number }>>({});
  const tempTimers = useRef<Record<string, number>>({});
  const shownTemps = Object.fromEntries(
    Object.entries(temps).map(([id, t]) => {
      const e = tempEdits[id];
      return [id, e && e.from === t.target ? { ...t, target: e.value } : t];
    }),
  );

  function changeTemp(d: Device, delta: number) {
    const id = d.deviceId;
    const t = shownTemps[id];
    const field = tempFieldFor(null, t?.mode); // field per mode, as in the LG docs
    if (t?.target === undefined || !field) return;
    const next = Math.min(t.max ?? 30, Math.max(t.min ?? 18, t.target + delta));
    if (next === t.target) return;
    setTempEdits((prev) => ({ ...prev, [id]: { from: temps[id]?.target, value: next } }));
    window.clearTimeout(tempTimers.current[id]);
    tempTimers.current[id] = window.setTimeout(() => {
      void control
        .runControl(
          id,
          { temperature: { [field]: next, unit: t.unit ?? "C" } },
          { temperature: { targetTemperature: next } }, // the state always reports it as targetTemperature
        )
        .finally(() => setTempEdits((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => k !== id))));
    }, 500);
  }

  function togglePower(d: Device) {
    const on = power[d.deviceId];
    if (on === undefined || d.deviceInfo.deviceType !== "DEVICE_AIR_CONDITIONER") return;
    void control.runControl(d.deviceId, { operation: { airConOperationMode: on ? "POWER_OFF" : "POWER_ON" } });
  }

  async function savePat() {
    const token = patInput.trim();
    if (!token) return;
    await invoke("save_pat", { token });
    resetClientId();
    live.enableForNewToken();
    setPatInput("");
    setPat(token);
    setShowSettings(false);
  }

  async function removeToken() {
    await live.stopAndForget();
    await invoke("delete_pat");
    resetClientId(); // the next token (maybe another account) registers its own client
    setPat(null);
    setDevices([]);
    setSelected(null);
    setState(null);
    setShowSettings(false);
  }

  const summary = Object.fromEntries(Object.entries(washers).map(([id, raw]) => [id, washerSummary(raw) ?? ""]));

  const overlay = <LockOverlay locked={control.locked} />;

  if (selected && showTimer) {
    return (
      <>
        {overlay}
        {error && <pre className="error detail-error">{error}</pre>}
        <TimerScreen
          name={deviceName(selected)}
          state={state}
          profile={profile}
          onBack={() => setShowTimer(false)}
          onControl={sendControl}
        />
      </>
    );
  }

  if (selected) {
    return (
      <>
        {overlay}
        {error && <pre className="error detail-error">{error}</pre>}
        <Detail
          name={deviceName(selected)}
          isAirConditioner={selected.deviceInfo.deviceType === "DEVICE_AIR_CONDITIONER"}
          isWasher={selected.deviceInfo.deviceType === "DEVICE_WASHER"}
          deviceType={selected.deviceInfo.deviceType}
          modelName={selected.deviceInfo.modelName}
          state={state}
          profile={profile}
          loading={stateBusy}
          live={live.live === "connected"}
          onBack={() => {
            setSelected(null);
            setState(null);
            setShowTimer(false);
            setError("");
          }}
          onControl={sendControl}
          onOpenTimer={() => setShowTimer(true)}
        />
      </>
    );
  }

  if (!patLoaded) return null;

  if (showAbout) return <About onBack={() => setShowAbout(false)} />;

  if (showSettings || !pat) {
    return (
      <Settings
        settings={settings}
        onSettings={setSettings}
        hasToken={!!pat}
        patInput={patInput}
        onPatInput={setPatInput}
        onSavePat={savePat}
        onRemoveToken={removeToken}
        liveWanted={live.liveWanted}
        liveStatus={live.live}
        lastEvent={lastEvent}
        onToggleLive={live.toggle}
        onReconnect={live.reconnect}
        onAbout={() => setShowAbout(true)}
        error={error}
        onBack={pat ? () => setShowSettings(false) : undefined}
      />
    );
  }

  return (
    <Home
      devices={devices}
      power={power}
      temps={shownTemps}
      summary={summary}
      locked={control.locked}
      busy={busy}
      error={error}
      live={live.live}
      liveWanted={live.liveWanted}
      onSettings={() => setShowSettings(true)}
      onRetry={() => refresh()}
      onSelect={selectDevice}
      onTogglePower={togglePower}
      onChangeTemp={changeTemp}
    />
  );
}
