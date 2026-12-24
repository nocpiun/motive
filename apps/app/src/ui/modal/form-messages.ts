import type { FormValidationMessages } from "@motive/ui";

import { $ } from "@/common/i18n";

export const numberInputLabels = {
  incrementLabel: $("form.increment"),
  decrementLabel: $("form.decrement")
};

export const formMessages: FormValidationMessages = {
  required: $("form.required"),
  invalidNumber: $("form.invalid-number"),
  min: (min) => $("form.min").replace("{min}", String(min)),
  max: (max) => $("form.max").replace("{max}", String(max)),
  step: (step) => $("form.step").replace("{step}", String(step))
};
