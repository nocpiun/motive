import type { IconNode } from "lucide";

import type { SwitcherOptions } from "../switcher/switcher";
import type { ToggleOptions } from "../toggle/toggle";
import type { InputOptions } from "./input/input";
import type { NumberInputOptions } from "./input/number-input";
import type { SelectOptions } from "./select/select";

export type FormValue = string | number | boolean | null;
export type FormValues<K extends PropertyKey = string> = Record<K, FormValue>;

interface Field<V> {
  name: string
  description?: string
  icon?: IconNode
  symbol?: string
  unit?: string
  required?: boolean
  validator?: (value: V) => string | null
}

type TextField = Field<string> & {
  type?: "input"
  controlOptions?: Omit<
    InputOptions,
    "defaultValue" | "minValue" | "maxValue" | "step"
  > & { type?: "text" }
};

type NumberField = Field<number> & {
  type?: "input"
  controlOptions: Omit<NumberInputOptions, "defaultValue"> & { type: "number" }
};

type SelectField = Field<string | null> & {
  type: "select"
  controlOptions: Omit<SelectOptions, "defaultValue">
};

type ToggleField = Field<boolean> & {
  type: "toggle"
  controlOptions?: Omit<ToggleOptions, "defaultValue">
};

type SwitcherField = Field<boolean> & {
  type: "switcher"
  controlOptions?: Omit<SwitcherOptions, "defaultValue">
};

export type FormField<V extends FormValue = FormValue> = V extends number
  ? NumberField
  : V extends boolean
    ? ToggleField | SwitcherField
    : TextField | SelectField;

export type FormFields<T extends FormValues<keyof T> = FormValues> = {
  [K in keyof T]: FormField<T[K]>
};

export interface FormValidationMessages {
  required?: string
  invalidNumber?: string
  min?: (min: number) => string
  max?: (max: number) => string
  step?: (step: number) => string
}
