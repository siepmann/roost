import type { Settings } from "./lg";

const AMERICAS = new Set("US CA MX BR AR CL CO PE UY PY BO EC VE CR PA DO GT HN SV NI PR JM TT CU".split(" "));
const ASIA_PACIFIC = new Set("KR JP CN TW HK IN AU NZ SG TH VN ID MY PH BD LK PK KH MM".split(" "));

/** First run: guess country and server region from the system language (changeable in Settings). */
export function defaultSettingsFor(language: string): Settings {
  const m = /[-_]([A-Za-z]{2})\b/.exec(language);
  const country = m ? m[1].toUpperCase() : "US";
  const region = AMERICAS.has(country) ? "aic" : ASIA_PACIFIC.has(country) ? "kic" : "eic";
  return { region, country };
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem("lg.settings");
    if (raw) return JSON.parse(raw) as Settings;
  } catch {
    /* ignore a corrupt value and start over */
  }
  return defaultSettingsFor(navigator.language ?? "");
}

export function saveSettings(settings: Settings) {
  localStorage.setItem("lg.settings", JSON.stringify(settings));
}
