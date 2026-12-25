import type { Meta, StoryObj } from "@storybook/html-vite";

import { Input, type InputOptions } from "@motive/ui";
import { expect, fn } from "storybook/test";

import { usePreview } from "../preview";
import { controlStates, fieldArgTypes, useVariants, variantParameters } from "../variants";

type Args = InputOptions & {
  onInput: (value: string) => void
  onDidChange: (value: string) => void
};

function createInput(host: HTMLElement, { onInput, onDidChange, ...options }: Args) {
  const ariaLabel = options.type === "number" ? "重力加速度" : "名称";
  const input = new Input(host, { ariaLabel, ...options });
  input.onInput(onInput);
  input.onDidChange(onDidChange);
  return input;
}

const meta = {
  title: "Forms/Input",
  args: {
    type: "text",
    placeholder: "输入名称",
    defaultValue: "",
    disabled: false,
    readOnly: false,
    size: "medium",
    width: 200,
    onInput: fn(),
    onDidChange: fn()
  },
  argTypes: {
    ...fieldArgTypes,
    type: { control: "radio", options: ["text", "number"] },
    minValue: { control: "number", if: { arg: "type", eq: "number" } },
    maxValue: { control: "number", if: { arg: "type", eq: "number" } },
    step: { control: "number", if: { arg: "type", eq: "number" } },
    maxLength: { control: "number", if: { arg: "type", eq: "text" } }
  },
  render: (args) => usePreview((host) => [createInput(host, args)])
} satisfies Meta<Args>;

export default meta;

export const Variants: StoryObj<Args> = {
  parameters: variantParameters,
  render: (args) => useVariants(["text", "number"], controlStates, (host, type, state) => {
    const defaultValue = type === "number" ? "9.8" : "小球 A";
    return createInput(host, { ...args, type, defaultValue, ...state });
  })
};

export const Sizes: StoryObj<Args> = {
  parameters: variantParameters,
  render: (args) => useVariants(fieldArgTypes.size.options, {
    占位: {},
    文本: { defaultValue: "小球 A" },
    数值: { type: "number", defaultValue: "9.8" }
  } as const, (host, size, options) => createInput(host, { ...args, size, ...options }))
};

export const Focused: StoryObj<Args> = {
  parameters: variantParameters,
  args: { defaultValue: "小球 A" },
  play: async ({ canvasElement }) => {
    const input = canvasElement.querySelector("input");
    const { borderWidth, paddingLeft } = getComputedStyle(input);
    await expect(input).toHaveStyle({ outlineStyle: "solid" });
    input.focus();
    await expect(input).toHaveStyle({ borderWidth, paddingLeft, outlineStyle: "none" });
  }
};

export const Text: StoryObj<Args> = {};
export const Numeric: StoryObj<Args> = {
  args: {
    type: "number",
    minValue: 0,
    step: .1,
    defaultValue: "9.8",
    placeholder: "m/s²"
  }
};
export const ReadOnly: StoryObj<Args> = { args: { defaultValue: "小球 A", readOnly: true } };
export const Disabled: StoryObj<Args> = { args: { defaultValue: "小球 A", disabled: true } };
