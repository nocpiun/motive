import type { FormFields } from "@motive/ui";
import type { LocalSettings } from "@/common/settings";

import {
  Languages,
  MonitorCog,
  Moon,
  PanelBottom
} from "lucide";

import { getLangList, getLocale } from "@/locales";
import { $ } from "@/common/i18n";

export const settingsFields = {
  language: {
    name: $("settings.language"),
    description: $("settings.language.description"),
    icon: Languages,
    type: "select",
    controlOptions: {
      selections: getLangList().map((lang) => ({
        value: lang,
        text: getLocale(lang)["lang"]
      }))
    }
  },
  layout: {
    name: $("settings.layout"),
    icon: PanelBottom,
    type: "select",
    controlOptions: {
      selections: [
        { value: "top", text: $("settings.layout.top") },
        { value: "bottom", text: $("settings.layout.bottom") }
      ]
    }
  },
  darkMode: {
    name: $("settings.dark-mode"),
    icon: Moon,
    type: "toggle"
  },
  fps: {
    name: $("settings.fps"),
    icon: MonitorCog,
    type: "toggle"
  }
} satisfies FormFields<LocalSettings>;
