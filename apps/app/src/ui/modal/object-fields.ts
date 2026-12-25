import type { FormFields } from "@motive/ui";
import type { ObjectSettings, ObjectType } from "@/simulator/object";

import { $ } from "@/common/i18n";

import { numberInputLabels } from "./form-messages";

export function getObjectFields(type: ObjectType): FormFields<ObjectSettings> {
  return {
    name: {
      name: $("modal.object."+ type +".name"),
      controlOptions: { type: "text", maxLength: 1 }
    },
    mass: {
      name: $("modal.object."+ type +".mass"),
      symbol: "m",
      unit: "kg",
      validator: (mass) => {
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
}
