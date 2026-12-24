import { getLocale } from "@/locales";

import { Settings } from "./settings";

export function getLang(): string {
  return Settings.get().getValue("language");
}

/**
 * I18n string getter
 *
 * @param key The key of the locale string
 * @returns {string} The locale string
 */
export function i18n(key: string): string {
  const lang = getLang();
  const locale = getLocale(lang);

  return locale[key] ?? key;
}

export { i18n as $ };
