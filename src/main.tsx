import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

// The desktop app is a menu bar popover: transparent window, rounded panel (see App.css).
// `?popover` previews that look in a plain browser.
if ("__TAURI_INTERNALS__" in window || new URLSearchParams(location.search).has("popover")) {
  document.documentElement.classList.add("popover");
}

// Production builds: no browser context menu (Reload, Inspect…). Kept in dev for the web inspector.
if (import.meta.env.PROD && "__TAURI_INTERNALS__" in window) {
  window.addEventListener("contextmenu", (e) => e.preventDefault());
}

async function boot() {
  // Plain browser (no Tauri, dev server only): run against the built-in demo backend.
  if (import.meta.env.DEV && !("__TAURI_INTERNALS__" in window)) {
    const { installMock } = await import("./mock");
    installMock();
  }
  ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}
void boot();
