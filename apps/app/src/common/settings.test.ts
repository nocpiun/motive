import {
  beforeEach,
  describe,
  expect,
  expectTypeOf,
  it,
  vi
} from "vitest";

import defaultLocalSettings from "@/assets/default-local-settings";
import { settingsStorageKey } from "./global";

describe("settings values", () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.removeItem(settingsStorageKey);
    sessionStorage.removeItem(settingsStorageKey);
  });

  it("initializes plain defaults once and separates local and session values", async () => {
    const { Settings, SettingsType } = await import("./settings");
    const settings = Settings.get();
    expect(settings.isFirstRun).toBe(true);
    expect(JSON.parse(localStorage.getItem(settingsStorageKey))).toStrictEqual(defaultLocalSettings);
    settings.addItem("gravity", 5, SettingsType.SESSION);
    settings.setValue("gravity", 6, SettingsType.SESSION);
    expect(settings.getValues(SettingsType.SESSION)).toStrictEqual({ gravity: 6 });
    expect(JSON.parse(sessionStorage.getItem(settingsStorageKey))).toStrictEqual({ gravity: 6 });
    expect(settings.getValue("gravity")).toBe(defaultLocalSettings.gravity);
    expect(settings.hasKey("toString")).toBe(false);
  });

  it("reads earlier numeric strings, fills missing values and ignores unrelated keys", async () => {
    localStorage.setItem(settingsStorageKey, JSON.stringify({
      gravity: "9.8",
      friction: 0,
      fps: false,
      language: "en-us",
      damping: " ",
      unknown: true
    }));
    const { Settings } = await import("./settings");
    const settings = Settings.get();
    expect(settings.isFirstRun).toBe(false);
    expectTypeOf(settings.getValue("gravity")).toEqualTypeOf<number>();
    expectTypeOf(settings.getValue("fps")).toEqualTypeOf<boolean>();
    expect(settings.getValues()).toStrictEqual({
      ...defaultLocalSettings,
      gravity: 9.8,
      friction: 0,
      fps: false,
      language: "en-us"
    });
  });

  it("isolates edits and notifies only changed fields after persisting the whole batch", async () => {
    const { Settings } = await import("./settings");
    const settings = Settings.get();
    const values = settings.getValues();
    values.gravity = 9.8;
    values.wallMode = false;
    expect(settings.getValues()).toStrictEqual(defaultLocalSettings);
    const changes = vi.fn(() => {
      expect(settings.getValues()).toStrictEqual(values);
      expect(JSON.parse(localStorage.getItem(settingsStorageKey))).toStrictEqual(values);
    });
    const listener = settings.onDidChange(changes);
    settings.setValues(values);
    settings.setValues(values);
    settings.setValue("wallMode", false);
    expect(changes).toHaveBeenCalledTimes(2);
    expect(changes).toHaveBeenCalledWith({ key: "gravity", value: 9.8 });
    expect(changes).toHaveBeenCalledWith({ key: "wallMode", value: false });
    values.gravity = 3;
    expect(settings.getValue("gravity")).toBe(9.8);
    listener.dispose();
  });

  it("falls back to defaults when the stored JSON is malformed", async () => {
    localStorage.setItem(settingsStorageKey, "{");
    const { Settings } = await import("./settings");
    expect(Settings.get().getValues()).toStrictEqual(defaultLocalSettings);
  });

  it("replaces unsupported options without dropping valid settings or writing on load", async () => {
    const stored = JSON.stringify({ language: "removed", layout: "unknown", gravity: 9.8 });
    localStorage.setItem(settingsStorageKey, stored);
    const { Settings } = await import("./settings");
    expect(Settings.get().getValues()).toStrictEqual({ ...defaultLocalSettings, gravity: 9.8 });
    expect(localStorage.getItem(settingsStorageKey)).toBe(stored);
  });
});
