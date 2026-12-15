import { openUrl } from "@tauri-apps/plugin-opener";

export const REPO_URL = "https://github.com/siepmann/roost";
export const ISSUES_URL = `${REPO_URL}/issues`;
export const PAT_URL = "https://connect-pat.lgthinq.com";

/** Opens a link in the default browser (a plain new tab in the browser demo). */
export function openExternal(url: string) {
  if ("__TAURI_INTERNALS__" in window && !("__LG_DEMO__" in window)) void openUrl(url);
  else window.open(url, "_blank");
}
