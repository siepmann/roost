import { describe, expect, it } from "vitest";
import { defaultSettingsFor } from "./settings-store";

describe("defaultSettingsFor", () => {
  it("maps the system language to a country and server region", () => {
    expect(defaultSettingsFor("pt-BR")).toEqual({ region: "aic", country: "BR" });
    expect(defaultSettingsFor("en-US")).toEqual({ region: "aic", country: "US" });
    expect(defaultSettingsFor("ja-JP")).toEqual({ region: "kic", country: "JP" });
    expect(defaultSettingsFor("de-DE")).toEqual({ region: "eic", country: "DE" });
  });
  it("falls back to the US when the language has no country", () => {
    expect(defaultSettingsFor("en")).toEqual({ region: "aic", country: "US" });
    expect(defaultSettingsFor("")).toEqual({ region: "aic", country: "US" });
  });
});
