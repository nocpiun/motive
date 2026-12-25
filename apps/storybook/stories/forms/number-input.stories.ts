import type { Meta, StoryObj } from "@storybook/html-vite";

import { NumberInput, type NumberInputOptions } from "@motive/ui";
import { expect, fn } from "storybook/test";

import { usePreview } from "../preview";
import { controlStates, fieldArgTypes, useVariants, variantParameters } from "../variants";

type Args = NumberInputOptions & {
  onInput: (value: number | null) => void
  onDidChange: (value: number) => void
};

function createNumberInput(host: HTMLElement, { onInput, onDidChange, ...options }: Args) {
  const input = new NumberInput(host, {
    ariaLabel: "数值",
    incrementLabel: "增加",
    decrementLabel: "减少",
    ...options
  });

  input.onInput(onInput);
  input.onDidChange(onDidChange);
  return input;
}

const meta = {
  title: "Forms/NumberInput",
  args: {
    size: "medium",
    width: 200,
    defaultValue: 9.8,
    minValue: 0,
    increment: .1,
    placeholder: "输入数值",
    disabled: false,
    readOnly: false,
    onInput: fn(),
    onDidChange: fn()
  },
  argTypes: {
    ...fieldArgTypes,
    defaultValue: { control: "number" },
    minValue: { control: "number" },
    maxValue: { control: "number" },
    step: { control: "number" },
    increment: { control: "number" }
  },
  render: (args) => usePreview((host) => [createNumberInput(host, args)])
} satisfies Meta<Args>;

export default meta;

export const Variants: StoryObj<Args> = {
  parameters: variantParameters,
  render: (args) => useVariants(
    fieldArgTypes.size.options,
    controlStates,
    (host, size, state) => createNumberInput(host, { ...args, size, ...state })
  )
};
export const Limits: StoryObj<Args> = {
  parameters: variantParameters,
  render: (args) => useVariants(
    fieldArgTypes.size.options,
    { 最小值: 0, 范围内: .5, 最大值: 1 },
    (host, size, defaultValue) => createNumberInput(host, {
      ...args,
      size,
      defaultValue,
      maxValue: 1
    })
  )
};
export const Decimal: StoryObj<Args> = {};
export const Integer: StoryObj<Args> = {
  args: { defaultValue: 3, step: 1, minValue: -10, maxValue: 10 }
};
export const Empty: StoryObj<Args> = { args: { defaultValue: null } };
export const Step: StoryObj<Args> = {
  args: { defaultValue: .2, step: .1, maxValue: .3 },
  parameters: variantParameters,
  play: async ({ canvas, userEvent }) => {
    const increase = canvas.getByRole("button", { name: "增加 数值" });
    const input = canvas.getByRole("spinbutton");
    await userEvent.click(increase);
    await expect(input).toHaveValue(.3);
    await expect(increase).toBeDisabled();
    await expect(input).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(input).toHaveValue(.2);
  }
};
