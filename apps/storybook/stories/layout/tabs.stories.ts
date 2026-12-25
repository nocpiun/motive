import type { Meta, StoryObj } from "@storybook/html-vite";

import { createElement, Tabs } from "@motive/ui";
import { Boxes, Camera, Shapes } from "lucide";
import { fn } from "storybook/test";

import { usePreview } from "../preview";

type Args = {
  appearance: "text" | "icon" | "both"
  disabled: boolean
  onDidChange: (value: string) => void
};

const items = [
  { value: "scene", label: "场景", icon: Boxes, content: "场景 1" },
  { value: "library", label: "物体库", icon: Shapes, content: "小球、木块" },
  { value: "snapshots", label: "快照", icon: Camera, content: "暂无快照" }
];

const meta = {
  title: "Layout/Tabs",
  args: { appearance: "both", disabled: false, onDidChange: fn() },
  argTypes: { appearance: { control: "radio", options: ["text", "icon", "both"] } },
  render: ({ appearance, disabled, onDidChange }) => usePreview((host) => {
    const tabs = new Tabs(host, { ariaLabel: "视图" });
    for(const item of items) {
      const panel = createElement("div", host);
      panel.tabIndex = 0;
      panel.style.padding = "10px";
      panel.textContent = item.content;
      tabs.addTab({
        value: item.value,
        label: item.label,
        panel,
        icon: appearance === "text" ? undefined : item.icon,
        iconOnly: appearance === "icon",
        disabled: disabled && item.value === "library"
      });
    }
    tabs.onDidChange(onDidChange);
    return [tabs];
  })
} satisfies Meta<Args>;

export default meta;
export const Text: StoryObj<Args> = { args: { appearance: "text" } };
export const IconOnly: StoryObj<Args> = { args: { appearance: "icon" } };
export const IconAndText: StoryObj<Args> = {};
export const WithDisabledTab: StoryObj<Args> = { args: { disabled: true } };
