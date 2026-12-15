# Roost

A small cross-platform desktop app (Windows, macOS, Linux) to monitor and control your LG ThinQ appliances
through LG's official **ThinQ Connect** API.

> **Independent open-source project. Not affiliated with, endorsed by or sponsored by LG Electronics.**
> You use your own Personal Access Token (PAT); LG's terms limit it to personal, non-commercial use.

Built with [Tauri 2](https://tauri.app), React and TypeScript. Your token is stored in the OS keychain.

## Supported devices

| Device | Status | What works |
| --- | --- | --- |
| Air conditioner | ✅ Tested on a real unit | Power, mode, target temperature (per mode), fan speed, swing, display light, timers, live updates |
| Washer | 🟡 Partly tested | Status and remaining time, Start/Stop/Power off/Wake up (only when the machine is on; commands untested) |
| Refrigerator, dryer, air purifier, robot cleaner, oven, dish washer, styler, shoes care | ⚪ Not implemented | Listed only; open one and press "Copy device report" to help add support |

- **Tested** means someone verified it on a real device. **Partly tested** means the screen was checked against real
  data but not every command was run. Nothing else has been run on real hardware.
- Known API limits: the API can't turn a powered-off washer on (error 2304), and exposes no beep/sound setting or
  washer programs.

**Have a device that isn't listed?** You can help without writing code: see [CONTRIBUTING.md](CONTRIBUTING.md).

## How it works

Roost lives in the **menu bar** (macOS) or **system tray** (Windows/Linux): there is no Dock or taskbar icon.
Click the tray icon to open the panel anchored under it; click anywhere else to close it. Right-click the icon for
**Open** and **Quit**. On Linux you need an AppIndicator library (for example `libayatana-appindicator3`).

## Run it

Requirements: [Node.js](https://nodejs.org), [Rust](https://rustup.rs) and the
[Tauri prerequisites](https://tauri.app/start/prerequisites/) for your OS.

```bash
npm install
npm run tauri dev
```

1. Create a PAT at [connect-pat.lgthinq.com](https://connect-pat.lgthinq.com).
2. The window starts hidden: click the tray icon, open Settings (gear), pick your region and country, and paste the token.

Without Tauri (`npm run dev`, then open http://localhost:1420) the app runs in **demo mode** with fake devices built
from the files in [`fixtures/`](fixtures). Handy for working on the UI.

## Develop

```bash
npm run check            # types, ESLint, Prettier, fixtures and tests (Vitest)
npm run format           # fix formatting
npm run build            # production build of the front end
```

Rust (inside `src-tauri/`): `cargo fmt`, `cargo clippy --all-targets -- -D warnings` and `cargo test`.
CI runs the same checks on every push and pull request.

## License

[MIT](LICENSE). The license covers this project's code only; use of LG's API and your PAT is governed by LG's terms.
