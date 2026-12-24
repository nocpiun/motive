import type { Meta, StoryObj } from "@storybook/html-vite";

import { Button, Form, type FormFields } from "@motive/ui";
import { ArrowDown, BrickWall, PanelBottom } from "lucide";
import { fn } from "storybook/test";

import { usePreview } from "../preview";

interface Args {
  example: "parameters" | "object"
  gravity: number
  walls: boolean
  onSubmit: (fields: FormFields) => void
}

const meta = {
  title: "Forms/Form",
  args: { example: "parameters", gravity: 9.8, walls: true, onSubmit: fn() },
  argTypes: {
    example: { control: false },
    gravity: { if: { arg: "example", eq: "parameters" } },
    walls: { if: { arg: "example", eq: "parameters" } }
  },
  render: ({ example, gravity, walls, onSubmit }) => usePreview((host) => {
    host.style.width = "min(420px, 90vw)";
    const form = new Form(host);
    const fields: FormFields = (
      example === "object"
      ? {
        name: { name: "名称", value: "小球 A" },
        mass: { name: "质量", description: "m / kg", value: 1, controlOptions: { type: "number", minValue: 0.01 } },
        fixed: { name: "固定位置", type: "switcher", value: false, controlOptions: { text: "固定" } }
      }
      : {
        layout: {
          name: "面板布局", type: "select", icon: PanelBottom, value: "bottom",
          controlOptions: { selections: [{ value: "top", text: "靠上" }, { value: "bottom", text: "靠下" }] }
        },
        walls: { name: "边界墙", type: "toggle", icon: BrickWall, value: walls },
        gravity: {
          name: "重力加速度", icon: ArrowDown, description: "g / m/s²", value: gravity,
          controlOptions: { type: "number", minValue: 0 }
        }
      }
    );
    form.registerList(fields);
    form.onSubmit(onSubmit);
    const submit = new Button(host, { text: "提交", color: "primary" });
    submit.element.style.marginTop = "16px";
    submit.onClick(() => form.submit());
    return [form, submit];
  })
} satisfies Meta<Args>;

export default meta;

export const Parameters: StoryObj<Args> = {};
export const ObjectProperties: StoryObj<Args> = { args: { example: "object" } };
