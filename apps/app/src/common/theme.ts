import { Emitter } from "@motive/core";

import { Settings } from "./settings";

const change = new Emitter<boolean>();

export const onDidChangeTheme = change.event;

export function isDarkMode() {
  return document.documentElement.dataset.theme === "dark";
}

/** Apply a preview without persisting the settings form. */
export function applyTheme(dark: boolean) {
  const root = document.documentElement;
  const theme = dark ? "dark" : "light";
  if(root.dataset.theme === theme) return;

  root.dataset.theme = theme;
  change.fire(dark);
}

export function bindTheme() {
  const settings = Settings.get();
  applyTheme(settings.getValue("darkMode"));
  return settings.onDidChange(({ key, value }) => {
    if(key === "darkMode") applyTheme(value === true);
  });
}
