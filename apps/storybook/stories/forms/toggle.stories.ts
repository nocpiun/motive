import type { Meta, StoryObj } from "@storybook/html-vite";

import { Toggle, type ToggleOptions } from "@motive/ui";
import { fn } from "storybook/test";

import { usePreview } from "../preview";
import { controlStates, useVariants, variantParameters } from "../variants";

type Args = ToggleOptions & { onDidChange: (value: boolean) => void };

const meta = {
  title: "Forms/Toggle",
  args: {
    tooltip: "显示 FPS",
    defaultValue: true,
    disabled: false,
    readOnly: false,
    onDidChange: fn()
  },
  render: ({ onDidChange, ...options }) => usePreview((host) => {
    const control = new Toggle(host, options);
    control.onDidChange(onDidChange);
    return [control];
  })
} satisfies Meta<Args>;

export default meta;

export const Variants: StoryObj<Args> = {
  parameters: variantParameters,
  render: ({ tooltip, onDidChange }) => useVariants(
    ["off", "on"],
    controlStates,
    (host, value, state) => {
      const toggle = new Toggle(host, {
        tooltip,
        defaultValue: value === "on",
        ...state
      });
      toggle.onDidChange(onDidChange);
      return toggle;
    }
  )
};

export const Off: StoryObj<Args> = { args: { defaultValue: false } };
export const Default: StoryObj<Args> = { name: "On" };
export const ReadOnly: StoryObj<Args> = { args: { readOnly: true } };
export const Disabled: StoryObj<Args> = { args: { disabled: true } };
