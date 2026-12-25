import type { Meta, StoryObj } from "@storybook/html-vite";

import { ButtonGroup, type ButtonGroupOptions } from "@motive/ui";
import {
  Box,
  BrickWall,
  type IconNode,
  MousePointer2,
  Pause,
  Play,
  RotateCw,
  Settings,
  StepForward
} from "lucide";
import { fn } from "storybook/test";

import { usePreview } from "../preview";
import {
  buttonArgTypes,
  buttonColors,
  buttonSizes,
  buttonVariants,
  useVariants,
  variantParameters
} from "../variants";

type Args = ButtonGroupOptions & {
  onPause: (paused: boolean) => void
  onReset: () => void
  onTool?: (tool: string, active?: boolean) => void
};

interface Example {
  content?: "icons" | "text" | "both"
  paused?: boolean
  resetDisabled?: boolean
}

function createGroup(
  host: HTMLElement,
  { onPause, onReset, ...options }: Args,
  example: Example = {}
) {
  const { content = "icons", paused = false, resetDisabled = false } = example;
  const group = new ButtonGroup(host, options);
  const label = (text: string, icon: IconNode) => ({
    icon: content === "text" ? undefined : icon,
    text: content === "icons" ? undefined : text,
    tooltip: content === "icons" ? text : undefined
  });
  group.addSwitcher({ ...label("暂停", Pause), defaultValue: paused }, onPause);
  group.addButton({ ...label("重置", RotateCw), disabled: resetDisabled }, onReset);
  return group;
}

const meta = {
  title: "Actions/ButtonGroup",
  args: {
    disabled: false,
    color: "secondary",
    variant: "solid",
    size: "medium",
    onPause: fn(),
    onReset: fn()
  },
  argTypes: buttonArgTypes,
  render: (args) => usePreview((host) => [createGroup(host, args)])
} satisfies Meta<Args>;

export default meta;

export const Variants: StoryObj<Args> = {
  parameters: variantParameters,
  render: (args) => useVariants(buttonColors, {
    实心: "solid",
    描边: "outline",
    幽灵: "ghost"
  } as const, (host, color, variant) => (
    createGroup(host, { ...args, color, variant }, { content: "both" })
  ))
};

export const Sizes: StoryObj<Args> = {
  parameters: variantParameters,
  render: (args) => useVariants(buttonSizes, {
    纯文字: "text",
    图标与文字: "both",
    仅图标: "icons"
  } as const, (host, size, content) => createGroup(host, { ...args, size }, { content }))
};

export const States: StoryObj<Args> = {
  parameters: variantParameters,
  render: (args) => useVariants(buttonColors, {
    默认: {},
    已选中: { paused: true },
    部分禁用: { resetDisabled: true },
    全部禁用: { disabled: true }
  }, (host, color, { disabled, ...example }) => (
    createGroup(host, { ...args, color, disabled }, example)
  ))
};

export const SecondaryComparison: StoryObj<Args> = {
  parameters: variantParameters,
  args: { onTool: fn() },
  render: ({ onTool }) => useVariants(buttonVariants, {
    "仅 Button": "buttons",
    "仅 Switcher": "switchers",
    混排: "mixed"
  } as const, (host, variant, composition) => {
    const group = new ButtonGroup(host, { color: "secondary", variant });
    const tools = {
      settings: { icon: Settings, tooltip: "设置" },
      wall: { icon: BrickWall, tooltip: "边界墙" },
      reset: { icon: RotateCw, tooltip: "重置实验" }
    };
    for(const [name, tool] of Object.entries(tools)) {
      if(
        composition === "switchers"
        || (composition === "mixed" && name === "wall")
      ) {
        group.addSwitcher(tool, (active) => onTool(name, active));
      } else {
        group.addButton(tool, () => onTool(name));
      }
    }
    return group;
  })
};

export const PanelToolbar: StoryObj<Args> = {
  args: { onTool: fn() },
  render: ({ onPause, onReset, onTool, ...options }) => usePreview((host) => {
    // Match the simulator's toolbar surface without importing the application.
    host.style.backgroundColor = "var(--tw-color-gray-100)";
    host.style.padding = "7px";
    const group = new ButtonGroup(host, options);
    group.addButton({ icon: Settings, tooltip: "设置" }, () => onTool("settings"));
    group.addButton({ icon: Box, tooltip: "管理" }, () => onTool("manager"));
    group.addSwitcher({
      icon: MousePointer2,
      tooltip: "鼠标模式"
    }, (active) => onTool("mouse", active));
    group.addSwitcher({
      icon: BrickWall,
      tooltip: "边界墙",
      defaultValue: true
    }, (active) => onTool("wall", active));
    group.addButton({ icon: RotateCw, tooltip: "重置实验" }, onReset);
    const pause = group.addSwitcher({ icon: Pause, tooltip: "暂停" });
    const step = group.addButton({
      icon: StepForward,
      tooltip: "单步运行",
      disabled: true
    }, () => onTool("step"));

    pause.onDidChange((paused) => {
      pause.setIcon(paused ? Play : Pause);
      pause.setTooltip(paused ? "继续" : "暂停");
      step.disabled = !paused;
      onPause(paused);
    });
    return [group];
  })
};

export const Primary: StoryObj<Args> = { args: { color: "primary" } };
export const Toolbar: StoryObj<Args> = { name: "Secondary" };
export const Success: StoryObj<Args> = { args: { color: "success" } };
export const Danger: StoryObj<Args> = { args: { color: "danger" } };
export const Disabled: StoryObj<Args> = { args: { disabled: true } };
