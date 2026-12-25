import type { Meta, StoryObj } from "@storybook/html-vite";

import { Button } from "@motive/ui";
import { Copy, Trash2 } from "lucide";
import { fn } from "storybook/test";

import { usePreview } from "../preview";

interface Args {
  icons: boolean
  nested: boolean
  onSelect: (item: string) => void
}

const meta = {
  title: "Feedback/ContextMenu",
  args: { icons: true, nested: true, onSelect: fn() },
  render: ({ icons, nested, onSelect }) => usePreview((host) => [
    new Button(host, {
      text: "右键打开菜单",
      contextMenuItems: [
        { icon: icons ? Copy : undefined, text: "复制", action: () => onSelect("copy") },
        {
          text: "对齐",
          hidden: !nested,
          subItems: [
            { text: "左对齐", action: () => onSelect("left") },
            { text: "右对齐", action: () => onSelect("right") }
          ]
        },
        { separator: true, hidden: !nested },
        { icon: icons ? Trash2 : undefined, text: "删除", action: () => onSelect("delete") }
      ]
    })
  ])
} satisfies Meta<Args>;

export default meta;

export const Simple: StoryObj<Args> = { args: { icons: false, nested: false } };
export const WithIcons: StoryObj<Args> = { args: { nested: false } };
export const Nested: StoryObj<Args> = {};
