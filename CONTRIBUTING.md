# Contributing

The biggest limit of this project is hardware: the maintainer only owns an air conditioner and a washer. The most
valuable contribution is **data from a device we don't have**. No coding needed.

## 1. Send a device report (5 minutes)

1. Run the app and open your device.
2. At the bottom of the screen, press **Copy device report**. It only appears for device types that don't have a screen yet (the ones you can help add).
   It copies the device type, model, state and profile, **without** device IDs, names, groups or locations.
3. Open a **Device report** issue and paste it. Say what you tried and what worked or failed (include the exact
   error text if a command was refused).
4. Read the text before posting. Remove anything that identifies you or your home. Never include your PAT.

Useful extra reports: the same device in different states (off, running, error), since the state changes shape.

## 2. Add a fixture (a pull request)

A fixture is a JSON file that makes a device available to everyone in demo mode and keeps the UI from breaking.

```
fixtures/<device-type>/<short-description>.json
{
  "deviceType": "DEVICE_WASHER",     // as returned by the API
  "modelName": null,                 // optional
  "source": "How it was captured",   // required; say if reconstructed from the docs
  "notes": "Anything surprising",    // optional
  "state":   { ... },                // GET /devices/{id}/state  (response)
  "profile": { ... }                 // GET /devices/{id}/profile (response)
}
```

Then run `npm run check:fixtures`. It rejects invalid JSON, missing fields and anything that looks like a device ID
or token.

## 3. Build or fix a device screen

- Prefer driving the UI from the **profile** (what is writable, allowed values) over hard-coding models.
- Follow the commands in LG's [Device Profile docs](https://smartsolution.developer.lge.com/en/apiManage/device_profile).
- Controls for a device type nobody has tested on real hardware go behind the "experimental" label in the README
  table. Move it to "Tested" only when a person with the device confirms the commands work.
- A command goes through `runControl` in `src/App.tsx`: the UI locks, then re-reads the device until it shows the
  expected result. Pass what the **state** should look like afterwards (it can differ from the command body).

## 4. Add a language

Texts live in `src/i18n.ts`: one flat dictionary per language, with English as the reference.
1. Add the language to `LANGUAGES` (code and its own name, for example `{ code: "es-ES", name: "Español" }`).
2. Add a dictionary typed `Dict` and register it in `dictionaries`; the compiler lists every missing key.
3. Translate the `v.*` entries too: they are the mode, fan and washer-state names the LG API sends in capitals. Names without a translation fall back to a readable English form.

## Before you open a pull request

- `npm run check` must pass (types, ESLint, Prettier, fixtures, tests). `npm run format` fixes formatting.
- In `src-tauri/`: `cargo fmt` and `cargo clippy --all-targets -- -D warnings` must be clean, and `cargo test` must pass.
- The same checks run in CI.

## Releases

Merging `develop` into `master` publishes a release automatically (`.github/workflows/release.yml`): it builds the macOS (Apple Silicon), Windows and Linux installers and attaches them to a GitHub Release named after the version. Before merging, bump `version` in `package.json`, `src-tauri/Cargo.toml` and `src-tauri/tauri.conf.json` (the three must match); if the tag `vX.Y.Z` already exists nothing is released.

To try the installers before releasing (for example to open the `.dmg` on a Mac), run **Build installers (test)** from the Actions tab on the branch you want. It builds macOS (Apple Silicon), Windows and Linux and keeps the files as run artifacts for 7 days, without a tag or a release.

Pull requests need the CI checks (front end, and Rust on Linux, macOS and Windows) to pass before they can be merged.

## Ground rules

- Use only LG's official ThinQ Connect API. Don't add code that uses LG's private/app APIs or asks for an LG password.
- Never commit tokens, certificates or real device IDs.
