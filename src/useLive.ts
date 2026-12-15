import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import {
  clientId,
  getRoute,
  issueCertificate,
  registerClient,
  resetClientId,
  subscribeEvents,
  takeFreshClientId,
  type Device,
  type Settings,
} from "./lg";
import type { Obj } from "./util";

interface Args {
  pat: string | null;
  settings: Settings;
  devicesRef: MutableRefObject<Device[]>;
  /** A real-time report arrived for a device. */
  onReport: (deviceId: string, report: Obj) => void;
  clearError: () => void;
}

/**
 * Real-time updates: registers this app with LG (client id + certificate), keeps the MQTT connection
 * (owned by the Rust side) and the event subscriptions alive, and reports what happens in `live`.
 */
export function useLive({ pat, settings, devicesRef, onReport, clearError }: Args) {
  // Live updates are on unless the user turned them off in Settings.
  const [liveWanted, setLiveWanted] = useState(() => localStorage.getItem("lg.live") !== "0");
  const [live, setLive] = useState("off");
  const renewTimer = useRef<number | undefined>(undefined);
  const started = useRef(false);
  const onReportRef = useRef(onReport);
  useEffect(() => {
    onReportRef.current = onReport;
  });

  // Events coming from the Rust MQTT client.
  useEffect(() => {
    const subs = [
      listen<string>("lg-mqtt", (e) => {
        try {
          const ev = (JSON.parse(e.payload) as { event?: { deviceId?: string; report?: Obj } }).event;
          if (ev?.deviceId && ev.report) onReportRef.current(ev.deviceId, ev.report);
        } catch {
          /* ignore non-JSON messages */
        }
      }),
      listen<string>("lg-mqtt-status", (e) => setLive(e.payload)),
    ];
    return () => {
      subs.forEach((p) => p.then((un) => un()));
    };
  }, []);

  async function subscribeAll(token: string) {
    await Promise.allSettled(devicesRef.current.map((d) => subscribeEvents(token, settings, d.deviceId, 24)));
  }

  async function start(token = pat, retried = false): Promise<void> {
    if (!token) return;
    started.current = true;
    setLive("connecting…");
    clearError();
    try {
      clientId();
      if (takeFreshClientId()) await invoke("mqtt_reset_identity"); // new client id: the old certificate no longer matches
      if (!(await invoke<boolean>("mqtt_has_identity"))) {
        await registerClient(token, settings);
        const csr = await invoke<string>("mqtt_make_csr");
        const cert = await issueCertificate(token, settings, csr);
        if (!cert.result) throw new Error("No certificate returned: " + JSON.stringify(cert));
        await invoke("mqtt_store_cert", {
          certPem: cert.result.certificatePem,
          topics: cert.result.subscriptions,
        });
      }
      const route = await getRoute(settings);
      const url = new URL(route.mqttServer);
      await invoke("mqtt_connect", {
        host: url.hostname,
        port: Number(url.port || 8883),
        clientId: clientId(),
      });
      await subscribeAll(token);
      // Event subscriptions expire after at most 24 h: renew them.
      window.clearInterval(renewTimer.current);
      renewTimer.current = window.setInterval(() => void subscribeAll(token), 23 * 3600 * 1000);
      localStorage.setItem("lg.live", "1");
    } catch (e) {
      // Live is a background feature: report problems in its status line (Settings), not as a page error.
      started.current = false;
      // LG answers 4xx when this client id is already registered with another certificate: start over once.
      if (!retried && /HTTP 4\d\d/.test(String(e))) {
        resetClientId();
        return start(token, true);
      }
      console.error("[live]", e); // technical detail stays out of the UI; Settings offers Reconnect
      setLive("error: " + String(e).replace(/^Error: /, ""));
    }
  }

  async function stop() {
    window.clearInterval(renewTimer.current);
    started.current = false;
    await invoke("mqtt_disconnect");
  }

  const wanted = () => localStorage.getItem("lg.live") !== "0";

  return {
    live,
    liveWanted,
    /** After the device list loads: connect, unless already connected or turned off. */
    startIfWanted(token: string) {
      if (wanted() && !started.current) void start(token);
    },
    /** Region/country changed: register again for the new region. */
    async restartIfWanted() {
      if (!wanted()) return;
      await stop();
      resetClientId(); // start() then registers a new client id and certificate
      await start();
    },
    /** Throws away the live identity (client id + certificate) and registers a new one. */
    async reconnect() {
      setLiveWanted(true);
      localStorage.setItem("lg.live", "1");
      await stop();
      resetClientId();
      await start();
    },
    async toggle(on: boolean) {
      setLiveWanted(on);
      localStorage.setItem("lg.live", on ? "1" : "0");
      if (on) await start();
      else {
        await stop();
        setLive("off");
      }
    },
    /** A freshly connected account gets live updates right away (they can be turned off in Settings). */
    enableForNewToken() {
      localStorage.setItem("lg.live", "1");
      setLiveWanted(true);
    },
    /** Token removed: stop, and forget the preference. */
    async stopAndForget() {
      await stop();
      localStorage.removeItem("lg.live");
      setLiveWanted(true);
    },
  };
}
