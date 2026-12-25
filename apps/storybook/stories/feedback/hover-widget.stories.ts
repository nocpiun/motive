import type { Meta, StoryObj } from "@storybook/html-vite";

import { Button, hoverProvider, type HoverWidgetPosition, listen } from "@motive/ui";

import { usePreview } from "../preview";

interface Args {
  title: string
  text: string
  position: HoverWidgetPosition
}

const meta = {
  title: "Feedback/HoverWidget",
  args: { title: "", text: "暂停模拟", position: "bottom-right" },
  argTypes: {
    position: {
      control: "select",
      options: ["top-left", "top-right", "bottom-left", "bottom-right"]
    }
  },
  render: ({ title, text, position }) => usePreview((host) => {
    const button = new Button(host, { text: "悬停或聚焦" });
    let widget: ReturnType<typeof hoverProvider.createTextHoverWidget>;
    const show = () => {
      if(widget?.element) return;
      const rect = button.element.getBoundingClientRect();
      const anchor = {
        x: rect.left + rect.width / 2,
        y: position.startsWith("top") ? rect.top - 6 : rect.bottom + 6
      };
      widget = (
        title
        ? hoverProvider.createTitleTextHoverWidget(title, text, anchor, position)
        : hoverProvider.createTextHoverWidget(text, anchor, position)
      );
    };
    const hide = () => {
      if(widget) hoverProvider.hide(widget);
      widget = null;
    };

    return [
      button.onHover(show),
      button.onUnhover(hide),
      listen(button.element, "focus", show),
      listen(button.element, "blur", hide),
      { dispose: hide },
      button
    ];
  })
} satisfies Meta<Args>;

export default meta;

export const Text: StoryObj<Args> = {};
export const WithTitle: StoryObj<Args> = {
  args: { title: "暂停模拟", text: "暂停后可以单步运行", position: "top-left" }
};
