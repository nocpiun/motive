import type { Meta, StoryObj } from "@storybook/html-vite";

import { InputGroup, type InputOptions } from "@motive/ui";
import { Box, Copy, Search, X } from "lucide";
import { expect, fn } from "storybook/test";

import { usePreview } from "../preview";
import { controlStates, fieldArgTypes, useVariants, variantParameters } from "../variants";

type Args = InputOptions & {
  example: "search" | "button" | "icons" | "prefix"
  onAction: (value: string) => void
};

function createGroup(host: HTMLElement, { example, onAction, ...options }: Args) {
  const group = new InputGroup(host, { ariaLabel: "物体名称", ...options });
  const action = () => onAction(group.input.value);
  switch(example) {
    case "search":
      group.addIcon(Search);
      group.addButton({ icon: X, ariaLabel: "清空" }, () => {
        group.input.value = "";
        group.focus();
        action();
      });
      break;
    case "button":
      group.addButton({ text: "查找", color: "primary" }, action);
      break;
    case "icons":
      group.addIcon(Box);
      group.addIcon(Search, "end");
      break;
    case "prefix":
      group.addButton({ icon: Copy, ariaLabel: "复制名称" }, action, "start");
      group.addButton({ icon: Search, ariaLabel: "查找" }, action);
      break;
  }
  return group;
}

const meta = {
  title: "Forms/InputGroup",
  args: {
    example: "search",
    size: "medium",
    width: 200,
    defaultValue: "小球 A",
    placeholder: "查找物体",
    disabled: false,
    readOnly: false,
    onAction: fn()
  },
  argTypes: {
    ...fieldArgTypes,
    example: { control: "select", options: ["search", "button", "icons", "prefix"] }
  },
  render: (args) => usePreview((host) => [createGroup(host, args)])
} satisfies Meta<Args>;

export default meta;

export const Variants: StoryObj<Args> = {
  parameters: variantParameters,
  render: (args) => useVariants(
    ["search", "button", "icons", "prefix"],
    controlStates,
    (host, example, state) => createGroup(host, { ...args, example, ...state })
  )
};
export const Sizes: StoryObj<Args> = {
  parameters: variantParameters,
  render: (args) => useVariants(fieldArgTypes.size.options, {
    图标和按钮: "search",
    文字按钮: "button",
    两侧按钮: "prefix"
  } as const, (host, size, example) => createGroup(host, { ...args, size, example }))
};
export const SearchField: StoryObj<Args> = {};
export const TextButton: StoryObj<Args> = { args: { example: "button" } };
export const LeadingButton: StoryObj<Args> = { args: { example: "prefix" } };
export const Clear: StoryObj<Args> = {
  parameters: variantParameters,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "清空" }));
    await expect(canvas.getByRole("textbox")).toHaveValue("");
    await expect(canvas.getByRole("textbox")).toHaveFocus();
  }
};
