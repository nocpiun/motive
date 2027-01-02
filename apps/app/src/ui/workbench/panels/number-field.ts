import type { FormField } from "@motive/ui";

import { $ } from "@/common/i18n";
import { numberInputLabels } from "@/ui/modal/form-messages";

export function numberField(name: string, unit: string, positive = false): FormField<number> {
  return {
    name,
    unit,
    validator: (value) => {
      if(value === null) return $("form.required");
      if(positive && (value <= 0 || !Number.isFinite(1 / value))) {
        return $("form.positive");
      }
      return null;
    },
    controlOptions: {
      ...numberInputLabels,
      type: "number",
      increment: .1,
      minValue: positive ? Number.MIN_VALUE : undefined
    }
  };
}
