import { fetch as tauriFetch } from "@tauri-apps/plugin-http";

// Outside Tauri (plain browser, `npm run dev` only) a built-in demo backend answers instead.
// It is imported dynamically behind `import.meta.env.DEV`, so it never ships in production builds.
const fetch: typeof tauriFetch = async (url, init) => {
  if (import.meta.env.DEV && "__LG_DEMO__" in window) {
    const { mockFetch } = await import("./mock");
    return mockFetch(String(url), init as RequestInit);
  }
  return tauriFetch(url, init);
};

// Public, fixed key published in LG's ThinQ API docs (not a secret).
const API_KEY = "v6GFvkweNo7DK7yD3ylIZ9w52aKBU0eJ7wLXkSR3";

export type Region = "kic" | "aic" | "eic";
export const REGIONS: Record<Region, string> = {
  kic: "South Asia, East Asia and Pacific",
  aic: "America",
  eic: "Europe, Middle East, Africa",
};

export interface Settings {
  region: Region;
  country: string; // ISO 3166-1 alpha-2
}

export interface Device {
  deviceId: string;
  deviceInfo: { deviceType?: string; alias?: string; modelName?: string; [k: string]: unknown };
}

/** 22-char url-safe base64 (no padding) of a UUID v4, as required by x-message-id. */
function messageId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

let freshClientId = false;
export function clientId(): string {
  let id = localStorage.getItem("lg.clientId");
  if (!id) {
    id = "roost-" + messageId();
    localStorage.setItem("lg.clientId", id);
    freshClientId = true;
  }
  return id;
}
/** Forget the client id so the next live start registers a new one (with a new certificate). */
export function resetClientId(): void {
  localStorage.removeItem("lg.clientId");
}
/** True once after a new client id was created: any stored MQTT certificate belongs to the old id. */
export function takeFreshClientId(): boolean {
  const f = freshClientId;
  freshClientId = false;
  return f;
}

async function call<T>(
  pat: string,
  s: Settings,
  method: "GET" | "POST" | "DELETE",
  path: string,
  body?: unknown,
  extraHeaders: Record<string, string> = {},
): Promise<T> {
  const res = await fetch(`https://api-${s.region}.lgthinq.com${path}`, {
    method,
    headers: {
      ...(pat ? { Authorization: `Bearer ${pat}` } : {}),
      "x-message-id": messageId(),
      "x-country": s.country.toUpperCase(),
      "x-client-id": clientId(),
      "x-api-key": API_KEY,
      "Content-Type": "application/json",
      ...extraHeaders,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${JSON.stringify(json)}`);
  }
  return (json as { response: T }).response;
}

export const listDevices = (pat: string, s: Settings) => call<Device[]>(pat, s, "GET", "/devices");

export const getState = (pat: string, s: Settings, id: string) =>
  call<Record<string, unknown>>(pat, s, "GET", `/devices/${id}/state`);

export const controlDevice = (pat: string, s: Settings, id: string, body: unknown) =>
  call<Record<string, never>>(pat, s, "POST", `/devices/${id}/control`, body, {
    // Only act when the device is in a controllable state.
    "x-conditional-control": "true",
  });

export const getProfile = (pat: string, s: Settings, id: string) =>
  call<Record<string, unknown>>(pat, s, "GET", `/devices/${id}/profile`);

// ---- Real-time (MQTT) ----

export interface Route {
  apiServer: string;
  mqttServer: string; // e.g. mqtts://host:8883
  webSocketServer: string;
}

export const getRoute = (s: Settings) => call<Route>("", s, "GET", "/route", undefined, { "x-service-phase": "OP" });

/** Fixed values documented by LG for MQTT clients. */
export const registerClient = (pat: string, s: Settings) =>
  call<unknown>(pat, s, "POST", "/client", {
    body: { type: "MQTT", "service-code": "SVC202", "device-type": "607" },
  });

export interface CertResult {
  resultCode?: string;
  result?: { certificatePem: string; subscriptions: string[] };
}

export const issueCertificate = (pat: string, s: Settings, csr: string) =>
  call<CertResult>(pat, s, "POST", "/client/certificate", {
    body: { "service-code": "SVC202", csr },
  });

/** Event subscriptions expire (1-24 h), so this must be renewed periodically. */
export const subscribeEvents = (pat: string, s: Settings, id: string, hours = 24) =>
  call<unknown>(pat, s, "POST", `/event/${id}/subscribe`, {
    expire: { unit: "HOUR", timer: hours },
  });
