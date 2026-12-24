export const version = "0.1.0";
export function getVersionString(): string {
  return "v"+ version + (import.meta.env.MODE === "development" ? " (dev)" : "");
}

export const settingsStorageKey = "motive:settings";
