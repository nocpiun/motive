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
    expect(settings.hasKey("gravity")).toBe(false);
    expect(settings.hasKey("toString")).toBe(false);
  });

  it("keeps interface preferences but ignores legacy experiment parameters", async () => {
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
    expectTypeOf(settings.getValue("fps")).toEqualTypeOf<boolean>();
    expect(settings.getValues()).toStrictEqual({
      ...defaultLocalSettings,
      fps: false,
      language: "en-us"
    });
  });

  it("isolates edits and notifies only changed fields after persisting the whole batch", async () => {
    const { Settings } = await import("./settings");
    const settings = Settings.get();
    const values = settings.getValues();
    values.darkMode = true;
    values.fps = false;
    expect(settings.getValues()).toStrictEqual(defaultLocalSettings);
    const changes = vi.fn(() => {
      expect(settings.getValues()).toStrictEqual(values);
      expect(JSON.parse(localStorage.getItem(settingsStorageKey))).toStrictEqual(values);
    });
    const listener = settings.onDidChange(changes);
    settings.setValues(values);
    settings.setValues(values);
    settings.setValue("fps", false);
    expect(changes).toHaveBeenCalledTimes(2);
    expect(changes).toHaveBeenCalledWith({ key: "darkMode", value: true });
    expect(changes).toHaveBeenCalledWith({ key: "fps", value: false });
    values.darkMode = false;
    expect(settings.getValue("darkMode")).toBe(true);
    listener.dispose();
  });

  it("falls back to defaults when the stored JSON is malformed", async () => {
    localStorage.setItem(settingsStorageKey, "{");
    const { Settings } = await import("./settings");
    expect(Settings.get().getValues()).toStrictEqual(defaultLocalSettings);
  });

  it("replaces unsupported options without dropping valid settings or writing on load", async () => {
    const stored = JSON.stringify({ language: "removed", layout: "unknown", fps: false });
    localStorage.setItem(settingsStorageKey, stored);
    const { Settings } = await import("./settings");
    expect(Settings.get().getValues()).toStrictEqual({ ...defaultLocalSettings, fps: false });
    expect(localStorage.getItem(settingsStorageKey)).toBe(stored);
  });
});
