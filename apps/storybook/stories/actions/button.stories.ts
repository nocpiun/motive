import type { Meta, StoryObj } from "@storybook/html-vite";

import { Button, type ButtonOptions } from "@motive/ui";
import { Check, Plus, Settings, Trash2 } from "lucide";
import { fn } from "storybook/test";

import { usePreview } from "../preview";
import {
  buttonArgTypes,
  buttonColors,
  buttonSizes,
  useVariants,
  variantParameters
} from "../variants";

const icons = {
  none: undefined,
  check: Check,
  plus: Plus,
  settings: Settings,
  trash: Trash2
};
const examples = {
  primary: { text: "新建", icon: "plus" },
  secondary: { text: "设置", icon: "settings" },
  success: { text: "保存", icon: "check" },
  danger: { text: "删除", icon: "trash" }
} as const;

type Args = Pick<
  ButtonOptions,
  "text" | "color" | "variant" | "size" | "disabled" | "loading" | "tooltip"
> & {
  icon: keyof typeof icons
  onClick: (event: MouseEvent) => void
};

function createButton(host: HTMLElement, { icon, onClick, ...options }: Args) {
  const button = new Button(host, { ...options, icon: icons[icon] });
  button.onClick(onClick);
  return button;
}

const meta = {
  title: "Actions/Button",
  args: {
    ...examples.primary,
    color: "primary",
    variant: "solid",
    size: "medium",
    disabled: false,
    loading: false,
    tooltip: "",
    onClick: fn()
  },
  argTypes: {
    ...buttonArgTypes,
    icon: { control: "select", options: Object.keys(icons) }
  },
  render: (args) => usePreview((host) => [createButton(host, args)])
} satisfies Meta<Args>;

export default meta;

export const Variants: StoryObj<Args> = {
  parameters: variantParameters,
  render: ({ onClick }) => useVariants(buttonColors, {
    实心: "solid",
    描边: "outline",
    幽灵: "ghost"
  } as const, (host, color, variant) => (
    createButton(host, { ...examples[color], color, variant, onClick })
  ))
};

export const Sizes: StoryObj<Args> = {
  parameters: variantParameters,
  render: (args) => useVariants(buttonSizes, {
    纯文字: { icon: "none" },
    图标与文字: {},
    仅图标: { text: "", tooltip: args.text }
  } as const, (host, size, options) => createButton(host, { ...args, ...options, size }))
};

export const States: StoryObj<Args> = {
  parameters: variantParameters,
  render: ({ onClick }) => useVariants(buttonColors, {
    默认: {},
    仅图标: { text: "" },
    禁用: { disabled: true },
    加载中: { loading: true },
    仅图标加载: { text: "", loading: true }
  }, (host, color, options) => {
    const example = examples[color];
    return createButton(host, {
      ...example,
      color,
      tooltip: options.text === "" ? example.text : "",
      ...options,
      onClick
    });
  })
};

export const Default: StoryObj<Args> = { name: "Primary" };
export const SmallToolbar: StoryObj<Args> = {
  parameters: variantParameters,
  render: ({ onClick }) => usePreview((host) => {
    const small = { color: "secondary", variant: "ghost", size: "small", onClick } as const;
    return [
      createButton(host, { ...small, text: "文件", icon: "none" }),
      createButton(host, { ...small, text: "编辑", icon: "none" }),
      createButton(host, { ...small, text: "新建", icon: "plus" }),
      createButton(host, { ...small, icon: "settings", tooltip: "设置" })
    ];
  })
};
export const Secondary: StoryObj<Args> = { args: { ...examples.secondary, color: "secondary" } };
export const Success: StoryObj<Args> = { args: { ...examples.success, color: "success" } };
export const Danger: StoryObj<Args> = { args: { ...examples.danger, color: "danger" } };
export const IconOnly: StoryObj<Args> = {
  args: { text: "", icon: "settings", tooltip: "设置", color: "secondary" }
};
export const Disabled: StoryObj<Args> = { args: { disabled: true } };
export const Loading: StoryObj<Args> = { args: { loading: true } };
export const IconOnlyLoading: StoryObj<Args> = { args: { ...IconOnly.args, loading: true } };
