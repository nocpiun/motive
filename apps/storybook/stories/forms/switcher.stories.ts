import type { Meta, StoryObj } from "@storybook/html-vite";

import { Switcher, type SwitcherOptions } from "@motive/ui";
import { fn } from "storybook/test";

import { usePreview } from "../preview";
import { buttonArgTypes, buttonColors, useVariants, variantParameters } from "../variants";

type Args = SwitcherOptions & { onDidChange: (value: boolean) => void };

const meta = {
  title: "Forms/Switcher",
  args: {
    text: "边界墙",
    color: "secondary",
    variant: "solid",
    size: "medium",
    defaultValue: true,
    disabled: false,
    readOnly: false,
    onDidChange: fn()
  },
  argTypes: buttonArgTypes,
  render: ({ onDidChange, ...options }) => usePreview((host) => {
    const control = new Switcher(host, options);
    control.onDidChange(onDidChange);
    return [control];
  })
} satisfies Meta<Args>;

export default meta;

export const Variants: StoryObj<Args> = {
  parameters: variantParameters,
  render: ({ text, variant, onDidChange }) => useVariants(buttonColors, {
    未选中: { defaultValue: false },
    已选中: { defaultValue: true },
    只读: { defaultValue: true, readOnly: true },
    禁用: { defaultValue: false, disabled: true }
  }, (host, color, options) => {
    const switcher = new Switcher(host, { text, color, variant, ...options });
    switcher.onDidChange(onDidChange);
    return switcher;
  })
};

export const Primary: StoryObj<Args> = { args: { color: "primary" } };
export const Default: StoryObj<Args> = { name: "Secondary" };
export const Unselected: StoryObj<Args> = { args: { defaultValue: false } };
export const ReadOnly: StoryObj<Args> = { args: { readOnly: true } };
export const Disabled: StoryObj<Args> = { args: { disabled: true } };
