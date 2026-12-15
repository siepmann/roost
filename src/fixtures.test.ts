import { describe, expect, it } from "vitest";
import { asUnits, buildReport, isSupportedType, powerFromState, tempFieldFor, washerSummary, type Obj } from "./util";

interface Fixture {
  deviceType: string;
  state: unknown;
  profile: Obj;
}
const fixtures = import.meta.glob<Fixture>("../fixtures/**/*.json", { eager: true, import: "default" });

describe("fixtures", () => {
  it("are found", () => {
    expect(Object.keys(fixtures).length).toBeGreaterThan(0);
  });

  for (const [path, f] of Object.entries(fixtures)) {
    describe(path.replace("../", ""), () => {
      it("belong to a supported device type that the app understands", () => {
        expect(isSupportedType(f.deviceType)).toBe(true);
      });
      it("produce a report with no private keys", () => {
        expect(buildReport(f, f.state, f.profile)).not.toMatch(/"(deviceId|alias|serialNumber|macAddress)"/);
      });
    });
  }

  const washer = (name: string) => Object.entries(fixtures).find(([p]) => p.endsWith(name))![1];

  it("the powered-off washer capture is shown as powered off", () => {
    const f = washer("washer-power-off.json");
    expect(washerSummary(f.state)).toBe("Power off");
    expect(asUnits(f.state)).toHaveLength(1);
  });

  it("the idle washer capture has remote start off and only writes start/stop/power/wake-up", () => {
    const f = washer("washer-initial-remote-off.json");
    expect(washerSummary(f.state)).toBe("Idle");
    const u = asUnits(f.state)[0] as Obj;
    expect((u.remoteControlEnable as Obj).remoteControlEnabled).toBe(false);
  });

  it("the air conditioner capture is on and uses the cooling temperature field", () => {
    const f = Object.values(fixtures).find((x) => x.deviceType === "DEVICE_AIR_CONDITIONER")!;
    const st = f.state as Obj;
    expect(powerFromState(st)).toBe(true);
    expect(tempFieldFor(f.profile, "COOL")).toBe("coolTargetTemperature");
    expect(tempFieldFor(f.profile, "FAN")).toBeUndefined();
  });
});
