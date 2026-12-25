import type { Meta, StoryObj } from "@storybook/html-vite";

import { Button, type IModal, Modal } from "@motive/ui";
import { Info, RotateCw, Save } from "lucide";
import { fn } from "storybook/test";

import { usePreview } from "../preview";

interface Args {
  kind: "information" | "confirmation" | "unsaved"
  title: string
  message: string
  width: number
  height: number
  onConfirm: () => void
  onDiscard?: () => void
}

interface IExampleModal extends IModal {
  show(): void
}

class ExampleModal extends Modal implements IExampleModal {
  public constructor(host: HTMLElement, {
    kind,
    title,
    message,
    width,
    height,
    onConfirm,
    onDiscard
  }: Args) {
    const actions = {
      information: { icon: Info, text: "知道了", color: "primary" },
      confirmation: { icon: RotateCw, text: "重置", color: "danger" },
      unsaved: { icon: Save, text: "保存", color: "primary" }
    } as const;
    const { icon, text, color } = actions[kind];
    super(host, {
      id: kind,
      icon,
      closeLabel: "关闭",
      title,
      width,
      height
    });
    this._container.style.whiteSpace = "pre-line";
    this._container.textContent = message;
    this._addFooterButton("confirm", { text, color }, "right", () => {
      onConfirm();
      this.close();
    });

    if(kind !== "information") {
      this._addFooterButton("cancel", { text: "取消" }, "right", () => this.close());
    }
    if(kind === "unsaved") {
      this._addFooterButton("discard", {
        text: "放弃更改",
        color: "danger",
        variant: "outline"
      }, "left", () => {
        onDiscard?.();
        this.close();
      });
    }
  }
}

const meta = {
  title: "Feedback/Modal",
  args: {
    kind: "confirmation",
    title: "重置实验",
    message: "确定要恢复所有物体的初始位置吗？",
    width: 360,
    height: 170,
    onConfirm: fn()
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

export const SplitFooter: StoryObj<Args> = {
  args: {
    kind: "unsaved",
    title: "关闭实验",
    message: "当前实验有未保存的更改，关闭前要保存吗？",
    width: 420,
    height: 190,
    onDiscard: fn()
  }
};

export const Scrollable: StoryObj<Args> = {
  args: {
    kind: "information",
    title: "自由落体实验",
    width: 400,
    height: 260,
    message: [
      "实验目标",
      "观察小球从静止开始下落的过程，比较不同重力加速度下小球到达地面的时间。",
      "准备实验",
      "暂停实验，选择小球工具，在画布上方放置一个小球。记下小球的起始位置。",
      "第一次观察",
      "在设置里将重力加速度设为 9.8 m/s²。保存后开始实验，观察小球下落时速度的变化。",
      "对照实验",
      "暂停并重置实验，将重力加速度减半。让小球从同一位置再次下落，比较两次实验的结果。"
    ].join("\n\n")
  }
};
