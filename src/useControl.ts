import { useRef, useState } from "react";
import { tr } from "./i18n";
import { controlDevice, getState, type Settings } from "./lg";
import type { Obj } from "./util";
import { matcher } from "./verify";

const VERIFY_MS = 15_000; // how long to wait for the device to show the new value
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface Args {
  pat: string | null;
  settings: Settings;
  /** The device's real, freshly read state. */
  onFresh: (deviceId: string, state: Obj) => void;
  setError: (message: string) => void;
}

/**
 * Sends a command, then locks the UI (spinner after 0.3 s) and re-reads the device until it shows the
 * expected values, so the screen only ever displays what the device really reports.
 */
export function useControl({ pat, settings, onFresh, setError }: Args) {
  const [locked, setLocked] = useState(false);
  // While a command is applied and verified, real-time events for that device are ignored.
  const lockedId = useRef<string | null>(null);

  /** `expected` mirrors the state shape (defaults to the command body) or is a predicate on the new state. */
  async function runControl(id: string, body: unknown, expected: unknown = body) {
    if (!pat || lockedId.current) return;
    lockedId.current = id;
    setLocked(true);
    setError("");
    try {
      await controlDevice(pat, settings, id, body);
      const done = matcher(expected);
      const deadline = Date.now() + VERIFY_MS;
      let fresh: Obj;
      let reached = false;
      for (;;) {
        await sleep(700);
        fresh = await getState(pat, settings, id);
        reached = done(fresh);
        if (reached || Date.now() > deadline) break;
      }
      onFresh(id, fresh);
      if (!reached) setError(tr("error.noChange"));
    } catch (e) {
      setError(String(e));
      try {
        onFresh(id, await getState(pat, settings, id));
      } catch {
        /* ignore */
      }
    } finally {
      lockedId.current = null;
      setLocked(false);
    }
  }

  return { locked, lockedId, runControl };
}
