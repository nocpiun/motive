import type { FormFields } from "@motive/ui";
import type { ObjectSettings } from "@/simulator/scene/scene-object";

import { $ } from "@/common/i18n";
import { numberInputLabels } from "@/ui/modal/form-messages";

export const objectFields: FormFields<ObjectSettings> = {
  name: { name: $("workbench.name") },
  symbol: {
    name: $("workbench.symbol"),
    controlOptions: { type: "text", maxLength: 4 }
  },
  mass: {
    name: $("workbench.mass"),
    symbol: "m",
    unit: "kg",
    validator: (mass) => {
      if(mass === null) return $("form.required");
      if(mass <= 0) return $("form.mass-positive");
      // Body also requires a finite inverse mass.
      return Number.isFinite(1 / mass) ? null : $("form.mass-too-small");
    },
    controlOptions: {
      ...numberInputLabels,
      type: "number",
      minValue: Number.MIN_VALUE,
      increment: .1
    }
  }
};
