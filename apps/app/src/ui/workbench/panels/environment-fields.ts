import type { FormFields } from "@motive/ui";
import type { Environment } from "@/simulator/scene/environment";

import {
  ArrowLeftRight,
  ArrowsUpFromLine,
  ArrowUpFromLine,
  BrickWall,
  MoveDown
} from "lucide";

import { $ } from "@/common/i18n";
import { numberInputLabels } from "@/ui/modal/form-messages";

function validateNumber(value: number | null) {
  return value === null ? $("form.required") : null;
}

export const environmentFields = {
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
    validator: validateNumber,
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
    validator: validateNumber,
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
    validator: validateNumber,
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
    validator: validateNumber,
    controlOptions: {
      ...numberInputLabels,
      type: "number",
      minValue: 1
    }
  },
} satisfies FormFields<Environment>;
