import { expect, it, vi } from "vitest";

import { Settings } from "./settings";
import { applyTheme, bindTheme, isDarkMode, onDidChangeTheme } from "./theme";

it("applies saved preferences and keeps theme previews out of storage", () => {
  const settings = Settings.get();
  const initial = settings.getValue("darkMode");
  settings.setValue("darkMode", true);
  const binding = bindTheme();
  const changed = vi.fn();
  const listener = onDidChangeTheme(changed);

  try {
    expect(document.documentElement.dataset.theme).toBe("dark");
    applyTheme(false);
    expect(isDarkMode()).toBe(false);
    expect(settings.getValue("darkMode")).toBe(true);
    settings.setValue("darkMode", false);
    expect(changed).toHaveBeenCalledExactlyOnceWith(false);

    settings.setValue("darkMode", true);
    expect(isDarkMode()).toBe(true);
    expect(changed).toHaveBeenLastCalledWith(true);
    binding.dispose();
    settings.setValue("darkMode", false);
    expect(isDarkMode()).toBe(true);
  } finally {
    listener.dispose();
    binding.dispose();
    settings.setValue("darkMode", initial);
    applyTheme(initial);
  }
});
