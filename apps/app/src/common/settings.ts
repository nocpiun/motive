import { Emitter } from "@motive/core";

import defaultLocalSettings from "@/assets/default-local-settings";
import defaultSessionSettings from "@/assets/default-session-settings";
import { getLangList } from "@/locales";

import { settingsStorageKey } from "./global";

export type LocalSettings = typeof defaultLocalSettings;
type SettingValue = LocalSettings[keyof LocalSettings];
type SettingsMap = Record<string, SettingValue>;

export enum SettingsType {
  LOCAL,
  SESSION
}

function loadSettings<T extends SettingsMap>(storage: Storage, defaults: T): T {
  const values = { ...defaults };
  const json = storage.getItem(settingsStorageKey);
  if(!json) {
    storage.setItem(settingsStorageKey, JSON.stringify(values));
    return values;
  }

  let stored: Record<string, unknown>;
  try {
    stored = JSON.parse(json);
  } catch {
    return values;
  }

  for(const key in defaults) {
    if(!Object.hasOwn(defaults, key)) continue;
    const fallback = defaults[key];
    let value = stored?.[key];
    // Earlier versions could persist the text of a numeric input.
    if(
      typeof fallback === "number"
      && typeof value === "string"
      && value.trim()
    ) {
      value = Number(value);
    }
    if(typeof value !== typeof fallback) continue;
    if(typeof value === "number" && !Number.isFinite(value)) continue;
    values[key] = value as T[typeof key];
  }
  return values;
}

export class Settings {
  private static _instance: Settings | null = null;
  private readonly _onDidChange = new Emitter<{ key: string, value: SettingValue }>();
  public readonly isFirstRun = !window.localStorage.getItem(settingsStorageKey);
  private readonly _local = loadSettings(window.localStorage, defaultLocalSettings);
  private readonly _session = loadSettings(window.sessionStorage, defaultSessionSettings);

  private constructor() {
    const { language, layout } = this._local;
    if(!getLangList().includes(language)) this._local.language = defaultLocalSettings.language;
    if(layout !== "top" && layout !== "bottom") this._local.layout = defaultLocalSettings.layout;
  }

  public static get(): Settings {
    if(!Settings._instance) Settings._instance = new Settings();
    return Settings._instance;
  }

  private _useSettings(type: SettingsType): [Storage, SettingsMap] {
    if(type === SettingsType.LOCAL) return [window.localStorage, this._local];
    return [window.sessionStorage, this._session];
  }

  public addItem(key: string, value: SettingValue, type: SettingsType = SettingsType.LOCAL) {
    const [storage, settings] = this._useSettings(type);
    settings[key] = value;
    storage.setItem(settingsStorageKey, JSON.stringify(settings));
  }

  public hasKey(key: string, type: SettingsType = SettingsType.LOCAL) {
    const [, settings] = this._useSettings(type);
    return Object.hasOwn(settings, key);
  }

  public getValue<K extends keyof LocalSettings>(key: K): LocalSettings[K];
  public getValue(key: string, type?: SettingsType): SettingValue;
  public getValue(key: string, type: SettingsType = SettingsType.LOCAL) {
    const [, settings] = this._useSettings(type);
    return settings[key];
  }

  public getValues(type?: SettingsType.LOCAL): LocalSettings;
  public getValues(type: SettingsType.SESSION): SettingsMap;
  public getValues(type: SettingsType = SettingsType.LOCAL) {
    const [, settings] = this._useSettings(type);
    return { ...settings };
  }

  public setValue<K extends keyof LocalSettings>(key: K, value: LocalSettings[K]): void;
  public setValue(key: string, value: SettingValue, type: SettingsType): void;
  public setValue(key: string, value: SettingValue, type: SettingsType = SettingsType.LOCAL) {
    this.setValues({ [key]: value }, type);
  }

  public setValues(values: Partial<LocalSettings>): void;
  public setValues(values: SettingsMap, type: SettingsType): void;
  public setValues(values: SettingsMap, type: SettingsType = SettingsType.LOCAL) {
    const [storage, settings] = this._useSettings(type);
    const changes = Object.entries(values).filter(([key, value]) => (
      Object.hasOwn(settings, key) && settings[key] !== value
    ));
    if(!changes.length) return;

    const patch = Object.fromEntries(changes);
    storage.setItem(settingsStorageKey, JSON.stringify({ ...settings, ...patch }));
    Object.assign(settings, patch);
    for(const [key, value] of changes) {
      this._onDidChange.fire({ key, value });
    }
  }

  public get onDidChange() {
    return this._onDidChange.event;
  }
}
