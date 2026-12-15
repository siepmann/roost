// Demo backend used only when the app runs in a plain browser (no Tauri). Never ships to users' devices
// as a data source: inside Tauri `lg.ts` talks to the real API.
import { deepMerge, type Obj } from "./util";
import acJson from "../fixtures/air-conditioner/split-cool-heat.json";
import washerJson from "../fixtures/washer/washer-power-off.json";

interface Fixture {
  state: unknown;
  profile: unknown;
}

const devices = [
  { deviceId: "demo-1", deviceInfo: { alias: "Ar Escritório", deviceType: "DEVICE_AIR_CONDITIONER" } },
  { deviceId: "demo-2", deviceInfo: { alias: "Ar sala", deviceType: "DEVICE_AIR_CONDITIONER" } },
  { deviceId: "demo-3", deviceInfo: { alias: "Lavadora", deviceType: "DEVICE_WASHER" } },
  // A type without a screen yet: shows the "Copy device report" flow.
  {
    deviceId: "demo-4",
    deviceInfo: { alias: "Geladeira", deviceType: "DEVICE_REFRIGERATOR", modelName: "DEMO-FRIDGE" },
  },
];

// Single source of truth for the demo devices: the files in /fixtures (see CONTRIBUTING.md).
const acFixture = acJson as unknown as Fixture;
const washerFixture = washerJson as unknown as Fixture;
const acState = (on: boolean): Obj =>
  deepMerge(structuredClone(acFixture.state as Obj), {
    operation: { airConOperationMode: on ? "POWER_ON" : "POWER_OFF" },
  });

const states: Record<string, Obj> = {
  "demo-1": acState(true),
  "demo-2": acState(false),
  "demo-3": structuredClone(washerFixture.state) as unknown as Obj,
  "demo-4": {
    doorStatus: [{ locationName: "MAIN", doorState: "CLOSE" }],
    temperature: [{ locationName: "FRIDGE", targetTemperature: 3, unit: "C" }],
  },
};
const acProfile = acFixture.profile as Obj;
const washerProfile = washerFixture.profile as Obj;

const json = (response: unknown) =>
  new Response(JSON.stringify({ messageId: "demo", timestamp: new Date().toISOString(), response }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });

function applyTimerCleanup(id: string) {
  for (const g of ["timer", "sleepTimer"]) {
    const cur = states[id][g] as Obj | undefined;
    if (!cur) continue;
    for (const k of ["Stop", "Start"]) {
      if (cur[`relative${k}Timer`] === "UNSET") {
        delete cur[`relativeHourTo${k}`];
        delete cur[`relativeMinuteTo${k}`];
      }
    }
  }
}

export async function mockFetch(url: string, init?: RequestInit): Promise<Response> {
  const path = new URL(url).pathname;
  const method = init?.method ?? "GET";
  await new Promise((r) => setTimeout(r, 120));
  if (path === "/devices") return json(devices);
  const m = path.match(/^\/devices\/([^/]+)\/(state|profile|control)$/);
  if (m) {
    const [, id, kind] = m;
    if (kind === "state") return json(states[id] ?? {});
    if (kind === "profile") {
      const type = devices.find((d) => d.deviceId === id)?.deviceInfo.deviceType;
      return json(type === "DEVICE_AIR_CONDITIONER" ? acProfile : type === "DEVICE_WASHER" ? washerProfile : {});
    }
    if (kind === "control" && method === "POST") {
      const body = JSON.parse(String(init?.body ?? "{}")) as Obj;
      // Like the real device: heatTargetTemperature is reported as targetTemperature,
      // and giving a timer hour/minute starts it.
      const t = body.temperature as Obj | undefined;
      const wm = (body.operation as Obj | undefined)?.washerOperationMode as string | undefined;
      if (id === "demo-3" && wm) {
        const u = (states[id] as unknown as Obj[])[0];
        const run = { START: "RUNNING", STOP: "PAUSE", POWER_OFF: "POWER_OFF", WAKE_UP: "INITIAL" }[wm] ?? "INITIAL";
        u.runState = { currentState: run };
        u.remoteControlEnable = { remoteControlEnabled: run !== "POWER_OFF" };
        u.timer = { ...(u.timer as Obj), remainHour: wm === "START" ? 1 : 0, remainMinute: wm === "START" ? 12 : 0 };
        return json({});
      }
      (window as unknown as Record<string, unknown>).__lastControl = JSON.parse(JSON.stringify(body)); // for tests
      for (const k of ["heatTargetTemperature", "coolTargetTemperature", "autoTargetTemperature"]) {
        if (t && typeof t[k] === "number") t.targetTemperature = t[k];
      }
      for (const g of ["timer", "sleepTimer"]) {
        const o = body[g] as Obj | undefined;
        if (!o) continue;
        for (const k of ["Stop", "Start"]) {
          if (`relativeHourTo${k}` in o) o[`relative${k}Timer`] = "SET";
          if (o[`relative${k}Timer`] === "UNSET") {
            delete o[`relativeHourTo${k}`];
            delete o[`relativeMinuteTo${k}`];
          }
        }
      }
      // Like a real unit: the new value shows up in reads a few seconds later (see APPLY_DELAY_MS).
      const delay = (window as unknown as { __applyDelay?: number }).__applyDelay ?? 0;
      if (delay > 0)
        setTimeout(() => {
          states[id] = deepMerge(states[id] ?? {}, body);
          applyTimerCleanup(id);
        }, delay);
      else states[id] = deepMerge(states[id] ?? {}, body);
      applyTimerCleanup(id);
      return json({});
    }
  }
  return json({});
}

/** Fake the few Tauri bridges the UI touches (keychain, MQTT, events). */
export function installMock() {
  const w = window as unknown as Record<string, unknown>;
  w.__LG_DEMO__ = true;
  w.__TAURI_INTERNALS__ = {
    transformCallback: () => 0,
    invoke: async (cmd: string) => (cmd === "load_pat" ? "demo-token" : cmd === "mqtt_has_identity" ? false : null),
  };
  w.__TAURI_EVENT_PLUGIN_INTERNALS__ = { unregisterListener: () => {} };
}
