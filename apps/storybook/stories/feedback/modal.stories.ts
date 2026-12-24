import type { Meta, StoryObj } from "@storybook/html-vite";

import { Button, Modal } from "@motive/ui";
import { Info, RotateCw } from "lucide";
import { fn } from "storybook/test";

import { usePreview } from "../preview";

interface Args {
  kind: "information" | "confirmation"
  title: string
  message: string
  width: number
  height: number
  onConfirm: () => void
}

class ExampleModal extends Modal {
  public constructor(host: HTMLElement, { kind, title, message, width, height, onConfirm }: Args) {
    const confirm = kind === "confirmation";
    super(host, { id: kind, icon: confirm ? RotateCw : Info, closeLabel: "关闭", title, width, height });
    this._container.textContent = message;
    this._addFooterButton("confirm", {
      text: confirm ? "重置" : "知道了", color: confirm ? "danger" : "primary"
    }, "right", () => {
      onConfirm();
      this.close();
    });
    if(confirm) this._addFooterButton("cancel", { text: "取消" }, "right", () => this.close());
  }
}

const meta = {
  title: "Feedback/Modal",
  args: {
    kind: "confirmation", title: "重置实验", message: "确定要恢复所有物体的初始位置吗？",
    width: 360, height: 170, onConfirm: fn()
  },
  argTypes: { kind: { control: false } },
  render: (args) => usePreview((host) => {
    const modal = new ExampleModal(host, args);
    const button = new Button(host, { text: "打开弹窗" });
    button.onClick(() => modal.show());
    return [button, modal];
  })
} satisfies Meta<Args>;

export default meta;

export const Confirmation: StoryObj<Args> = {};

export const Information: StoryObj<Args> = {
  args: { kind: "information", title: "实验已暂停", message: "现在可以拖动物体，调整初始位置。" }
};
