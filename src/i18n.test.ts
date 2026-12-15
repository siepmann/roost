import { afterEach, describe, expect, it } from "vitest";
import { defaultLanguage, fieldLabel, liveText, setLanguage, term, tr } from "./i18n";
import { washerSummary } from "./util";

afterEach(() => setLanguage("en-US"));

describe("i18n", () => {
  it("picks Portuguese for any pt system language and English otherwise", () => {
    expect(defaultLanguage("pt-BR")).toBe("pt-BR");
    expect(defaultLanguage("pt-PT")).toBe("pt-BR");
    expect(defaultLanguage("en-GB")).toBe("en-US");
    expect(defaultLanguage("de-DE")).toBe("en-US");
    expect(defaultLanguage("")).toBe("en-US");
  });

  it("fills placeholders", () => {
    expect(tr("timer.left", { time: "5 min" })).toBe("5 min left");
    setLanguage("pt-BR");
    expect(tr("timer.left", { time: "5 min" })).toBe("faltam 5 min");
  });

  it("translates API values and keeps a readable fallback for unknown ones", () => {
    expect(term("AIR_DRY")).toBe("Dry");
    expect(term("SOME_NEW_STATE")).toBe("Some new state");
    expect(fieldLabel("cycleCount")).toBe("Cycle count");
    setLanguage("pt-BR");
    expect(term("AIR_DRY")).toBe("Desumidificar");
    expect(term("SOME_NEW_STATE")).toBe("Some new state");
    expect(liveText("connected")).toBe("conectado");
    expect(liveText("error: boom")).toBe("error: boom");
  });

  it("builds the washer summary in the current language", () => {
    const running = [{ runState: { currentState: "RUNNING" }, timer: { remainHour: 1, remainMinute: 12 } }];
    expect(washerSummary(running)).toBe("Running · 1 h 12 min left");
    setLanguage("pt-BR");
    expect(washerSummary(running)).toBe("Lavando · faltam 1 h 12 min");
  });
});
