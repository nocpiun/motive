import type { Meta, StoryObj } from "@storybook/html-vite";

import { Tree } from "@motive/ui";
import { FileText, Folder, Layers } from "lucide";

import { usePreview } from "../preview";

type Args = {
  icons: boolean
  expanded: boolean
  collapsibleRoot: boolean
};

const meta = {
  title: "Layout/Tree",
  args: { icons: true, expanded: true, collapsibleRoot: false },
  render: ({ icons, expanded, collapsibleRoot }) => usePreview((host) => {
    host.style.width = "min(240px, 90vw)";
    const file = icons ? FileText : undefined;
    const folder = icons ? Folder : undefined;
    const tree = new Tree(host, {
      ariaLabel: "实验记录",
      items: [{
        label: "实验记录",
        current: true,
        icon: icons ? Layers : undefined,
        collapsible: collapsibleRoot,
        expanded: true,
        children: [
          { label: "说明", icon: file },
          {
            label: "自由落体",
            expanded,
            children: [
              { label: "实验步骤", icon: file },
              {
                label: "测量结果",
                icon: folder,
                children: [{ label: "高度", icon: file }, { label: "速度", icon: file }]
              }
            ]
          },
          { label: "单摆", children: [{ label: "实验步骤", icon: file }] }
        ]
      }]
    });
    return [tree];
  })
} satisfies Meta<Args>;

export default meta;
export const Expanded: StoryObj<Args> = {};
export const Collapsed: StoryObj<Args> = { args: { expanded: false } };
export const TextOnly: StoryObj<Args> = { args: { icons: false } };
export const CollapsibleRoot: StoryObj<Args> = { args: { collapsibleRoot: true } };
