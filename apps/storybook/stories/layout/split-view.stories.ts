import type { Meta, StoryObj } from "@storybook/html-vite";

import { SplitView, type SplitViewOptions } from "@motive/ui";
import { fn } from "storybook/test";

import { usePreview } from "../preview";

type Args = {
  axis: SplitViewOptions["axis"]
  threePanes: boolean
  nested: boolean
  onResize: (event: { side: "start" | "end", size: number }) => void
};

function pane(text: string, main = false) {
  const element = document.createElement("div");
  element.textContent = text;
  element.style.cssText = `
    display: grid;
    place-items: center;
    overflow: hidden;
    font-size: 14px;
    color: var(--mt-foreground-secondary);
    background: ${main ? "var(--mt-background)" : "var(--mt-surface-raised)"};
  `;
  return element;
}

const meta = {
  title: "Layout/SplitView",
  args: { axis: "x", threePanes: false, nested: false, onResize: fn() },
  argTypes: { axis: { control: "radio", options: ["x", "y"] } },
  render: ({ axis, threePanes, nested, onResize }) => usePreview((host) => {
    host.style.cssText = `
      width: min(840px, 90vw);
      height: min(440px, 80vh);
      border: 1px solid var(--mt-border);
    `;

    const main = nested ? document.createElement("div") : pane("主区域", true);
    const start = axis === "x" ? "左栏" : "上栏";
    const end = axis === "x" ? "右栏" : "下栏";
    const view = new SplitView(host, {
      axis,
      main,
      min: 120,
      start: { label: start, element: pane(start), min: 64, size: 144 },
      end: threePanes ? { label: end, element: pane(end), min: 64, size: 160 } : undefined
    });
    view.onResize(onResize);
    if(!nested) return [view];
    const inner = new SplitView(main, {
      main: pane("主区域", true),
      min: 96,
      axis: axis === "x" ? "y" : "x",
      end: { label: "控制区", element: pane("控制区"), min: 48, size: 88 }
    });
    inner.onResize(onResize);
    return [inner, view];
  })
} satisfies Meta<Args>;

export default meta;
export const Horizontal: StoryObj<Args> = {};
export const Vertical: StoryObj<Args> = { args: { axis: "y" } };
export const ThreePanes: StoryObj<Args> = { args: { threePanes: true } };
export const Nested: StoryObj<Args> = { args: { threePanes: true, nested: true } };
