import type { FormFields } from "@motive/ui";
import type { LocalSettings } from "@/common/settings";

import {
  ArrowLeftRight,
  ArrowsUpFromLine,
  ArrowUpFromLine,
  BrickWall,
  Languages,
  MonitorCog,
  Moon,
  MoveDown,
  PanelBottom
} from "lucide";

import { getLangList, getLocale } from "@/locales";
import { $ } from "@/common/i18n";

import { numberInputLabels } from "./form-messages";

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
  },
  wallMode: {
    name: $("settings.border-wall"),
    icon: BrickWall,
    type: "toggle"
  },
  gravity: {
    name: $("settings.gravity"),
    symbol: "g",
    unit: "m/s²",
    icon: MoveDown,
    type: "input",
    controlOptions: {
      ...numberInputLabels,
      type: "number",
      minValue: 0,
      increment: .1
    }
  },
  friction: {
    name: $("settings.friction"),
    symbol: "μ",
    icon: ArrowLeftRight,
    type: "input",
    controlOptions: {
      ...numberInputLabels,
      type: "number",
      minValue: 0,
      increment: .01
    }
  },
  damping: {
    name: $("settings.damping"),
    symbol: "γ",
    icon: ArrowsUpFromLine,
    type: "input",
    controlOptions: {
      ...numberInputLabels,
      type: "number",
      minValue: 0,
      maxValue: 1,
      increment: .01
    }
  },
  stableVelocity: {
    name: $("settings.stable-velocity"),
    symbol: "v",
    unit: "m/s",
    icon: ArrowUpFromLine,
    type: "input",
    controlOptions: {
      ...numberInputLabels,
      type: "number",
      minValue: 1
    }
  },
} satisfies FormFields<LocalSettings>;
