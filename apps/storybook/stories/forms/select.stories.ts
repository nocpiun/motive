import type { Meta, StoryObj } from "@storybook/html-vite";

import { Select, type SelectOptions } from "@motive/ui";
import { expect, fn } from "storybook/test";

import { usePreview } from "../preview";
import { controlStates, fieldArgTypes, useVariants, variantParameters } from "../variants";

type Args = Omit<SelectOptions, "selections"> & {
  onDidChange: (value: string | null) => void
};

const selections = [
  { value: "zh-cn", text: "简体中文 (中国大陆)" },
  { value: "zh-tw", text: "繁體中文 (台灣)" },
  { value: "en-us", text: "English (US)" }
];

function createSelect(host: HTMLElement, { onDidChange, ...options }: Args) {
  const select = new Select(host, { ...options, selections, ariaLabel: "语言" });
  select.onDidChange(onDidChange);
  return select;
}

const meta = {
  title: "Forms/Select",
  args: {
    placeholder: "选择语言",
    size: "medium",
    width: 220,
    readOnly: false,
    disabled: false,
    onDidChange: fn()
  },
  argTypes: {
    ...fieldArgTypes,
    defaultValue: { control: "select", options: selections.map(({ value }) => value) }
  },
  render: (args) => usePreview((host) => [createSelect(host, args)])
} satisfies Meta<Args>;

export default meta;

export const Variants: StoryObj<Args> = {
  parameters: variantParameters,
  render: (args) => useVariants(["placeholder", "selected"], controlStates, (host, row, state) => {
    const defaultValue = row === "selected" ? "zh-cn" : undefined;
    return createSelect(host, { ...args, defaultValue, ...state });
  })
};

export const Sizes: StoryObj<Args> = {
  parameters: variantParameters,
  render: (args) => useVariants(fieldArgTypes.size.options, {
    占位: {},
    已选择: { defaultValue: "zh-cn" },
    窄宽度: { defaultValue: "zh-cn", width: 120 }
  }, (host, size, options) => createSelect(host, { ...args, size, ...options }))
};

export const Opened: StoryObj<Args> = {
  parameters: variantParameters,
  args: { defaultValue: "zh-cn" },
  play: async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector("button");
    const { borderWidth, paddingLeft } = getComputedStyle(trigger);
    await expect(trigger).toHaveStyle({ outlineStyle: "solid" });
    trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(trigger).toHaveStyle({ borderWidth, paddingLeft, outlineStyle: "none" });
  }
};

export const Placeholder: StoryObj<Args> = {};
export const Selected: StoryObj<Args> = { args: { defaultValue: "zh-cn" } };
export const ReadOnly: StoryObj<Args> = { args: { defaultValue: "zh-cn", readOnly: true } };
export const Disabled: StoryObj<Args> = { args: { defaultValue: "zh-cn", disabled: true } };
