import type { Meta, StoryObj } from "@storybook/html-vite";

import {
  Button,
  Form,
  type FormFields,
  type FormGroupOptions,
  type FormOptions,
  type FormValues,
  type IModal,
  Modal
} from "@motive/ui";
import { BrickWall, Languages, PanelBottom, Settings } from "lucide";
import { expect, fn } from "storybook/test";

import { usePreview } from "../preview";

interface Args {
  example: "parameters" | "object" | "descriptions" | "units" | "grouped" | "states" | "validation"
  layout: FormOptions["layout"]
  width: number
  gravity: number
  walls: boolean
  onSubmit: (values: FormValues) => void
}

const groups: FormGroupOptions[] = [
  { title: "界面偏好", fields: ["language", "layout", "fps"] },
  { title: "实验环境", fields: ["walls", "gravity", "friction", "velocity"] }
];

const display = {
  language: {
    name: "语言",
    description: "更改后需要刷新页面",
    type: "select",
    controlOptions: {
      selections: [
        { value: "zh-cn", text: "简体中文（中国大陆）" },
        { value: "en-us", text: "English" }
      ]
    }
  },
  layout: {
    name: "面板布局",
    type: "select",
    controlOptions: {
      selections: [
        { value: "top", text: "靠上" },
        { value: "bottom", text: "靠下" }
      ]
    }
  },
  fps: { name: "显示 FPS", type: "toggle" }
} satisfies FormFields;

const environment = {
  walls: { name: "边界墙", type: "toggle" },
  gravity: {
    name: "重力加速度",
    symbol: "g",
    unit: "m/s²",
    controlOptions: { type: "number", minValue: 0 }
  },
  friction: {
    name: "地面摩擦系数",
    symbol: "μ",
    controlOptions: { type: "number", minValue: 0 }
  },
  velocity: {
    name: "反弹速度阈值",
    symbol: "v",
    unit: "m/s",
    controlOptions: { type: "number", minValue: 0 }
  }
} satisfies FormFields;

function registerExample(form: Form, { example, gravity, walls }: Args): void {
  const layout = "bottom";
  const language = "zh-cn";
  const name = "小球 A";
  const friction = 0.3;
  const velocity = 5;

  switch(example) {
    case "parameters":
      return form.registerList(
        { layout: display.layout, walls: environment.walls, gravity: environment.gravity },
        { layout, walls, gravity }
      );
    case "object":
      return form.registerList({
        name: { name: "名称" },
        mass: {
          name: "质量",
          symbol: "m",
          unit: "kg",
          controlOptions: { type: "number", minValue: 0.01 }
        },
        fixed: { name: "固定位置", type: "switcher", controlOptions: { text: "固定" } }
      }, { name, mass: 1, fixed: false });
    case "descriptions":
      return form.registerList({
        language: { ...display.language, icon: Languages },
        layout: { ...display.layout, icon: PanelBottom, description: "调整工具面板在画布中的显示位置" },
        gravity: { ...environment.gravity, description: "输入大于或等于零的数值" },
        walls: { ...environment.walls, icon: BrickWall, description: "防止物体从画布两侧移出实验区域" }
      }, { language, layout, gravity, walls });
    case "units":
      return form.registerList(
        {
          gravity: environment.gravity,
          friction: environment.friction,
          velocity: environment.velocity
        },
        { gravity, friction, velocity }
      );
    case "states":
      return form.registerList({
        name: { name: "名称", controlOptions: { readOnly: true } },
        layout: {
          ...display.layout,
          controlOptions: { ...display.layout.controlOptions, disabled: true }
        },
        walls: { ...environment.walls, controlOptions: { disabled: true } }
      }, { name, layout, walls });
    case "grouped":
      return form.registerList(
        { ...display, ...environment },
        {
          language,
          layout,
          fps: true,
          walls,
          gravity,
          friction,
          velocity
        }
      );
    case "validation":
      return form.registerList(validationFields, {
        name: "",
        shape: null,
        mass: 0,
        damping: 1.2
      });
  }
}

const validationFields = {
  name: { name: "名称", required: true, controlOptions: { placeholder: "输入物体名称" } },
  shape: {
    name: "形状",
    type: "select",
    required: true,
    controlOptions: {
      placeholder: "选择形状",
      selections: [
        { value: "ball", text: "小球" },
        { value: "block", text: "木块" }
      ]
    }
  },
  mass: {
    name: "质量",
    symbol: "m",
    unit: "kg",
    required: true,
    controlOptions: { type: "number" },
    validator: (value: number) => value > 0 ? null : "质量必须大于 0"
  },
  damping: {
    name: "恢复系数",
    description: "取值范围为 0 到 1",
    required: true,
    controlOptions: { type: "number", minValue: 0, maxValue: 1, step: 0.1 }
  }
} satisfies FormFields;

const messages = {
  required: "此项为必填项",
  invalidNumber: "请输入有效数字",
  min: (min: number) => `请输入不小于 ${min} 的数值`,
  max: (max: number) => `请输入不大于 ${max} 的数值`,
  step: (step: number) => `请按 ${step} 的步长输入`
};

interface IFormModal extends IModal {
  show(): void
}

class FormModal extends Modal implements IFormModal {
  public constructor(host: HTMLElement, args: Args) {
    super(host, {
      id: "form-preview",
      title: "设置",
      icon: Settings,
      closeLabel: "关闭",
      width: args.width
    });

    const form = this._register(new Form(this._container, {
      layout: args.layout,
      groups,
      messages
    }));
    this._register(this.onShow(() => registerExample(form, args)));
    this._register(this.onClose(() => form.unregisterList()));
    this._register(form.onSubmit(args.onSubmit));
    this._addFooterButton("save", { text: "保存", color: "primary" }, "right", () => {
      if(form.submit()) this.close();
    });
    this._addFooterButton("cancel", {
      text: "取消",
      variant: "outline"
    }, "right", () => this.close());
  }
}

const meta = {
  title: "Forms/Form",
  args: {
    example: "parameters",
    layout: "auto",
    width: 420,
    gravity: 9.8,
    walls: true,
    onSubmit: fn()
  },
  argTypes: {
    example: { control: false },
    layout: { control: "radio", options: ["auto", "horizontal", "vertical"] },
    width: { control: { type: "range", min: 240, max: 640, step: 10 } },
    gravity: { if: { arg: "example", neq: "object" } },
    walls: { if: { arg: "example", neq: "object" } }
  },
  render: (args) => usePreview((host) => {
    host.style.width = `min(${args.width}px, 90vw)`;
    const form = new Form(host, {
      layout: args.layout,
      groups: args.example === "grouped" ? groups : undefined,
      messages
    });
    registerExample(form, args);
    form.onSubmit(args.onSubmit);

    const submit = new Button(host, { text: "提交", color: "primary" });
    submit.element.style.marginTop = "16px";
    submit.onClick(() => form.submit());

    if(args.example === "validation") {
      const fill = new Button(host, { text: "填入示例" });
      const reset = new Button(host, { text: "重置", variant: "outline" });
      fill.element.style.marginLeft = "8px";
      reset.element.style.marginLeft = "8px";

      fill.onClick(() => form.setValues({
        name: "小球 A",
        shape: "ball",
        mass: 1,
        damping: 0.9
      }));
      reset.onClick(() => form.reset());
      return [form, submit, fill, reset];
    }
    return [form, submit];
  })
} satisfies Meta<Args>;

export default meta;

export const Parameters: StoryObj<Args> = {};
export const ObjectProperties: StoryObj<Args> = { args: { example: "object" } };
export const Grouped: StoryObj<Args> = { args: { example: "grouped", width: 500 } };
export const WithDescriptions: StoryObj<Args> = { args: { example: "descriptions" } };
export const WithUnits: StoryObj<Args> = {
  args: { example: "units" },
  argTypes: { walls: { table: { disable: true } } }
};
export const DisabledAndReadOnly: StoryObj<Args> = {
  args: { example: "states" },
  argTypes: { gravity: { table: { disable: true } } }
};
export const Vertical: StoryObj<Args> = { args: { example: "descriptions", layout: "vertical" } };
export const Responsive: StoryObj<Args> = { args: { example: "grouped", width: 320 } };
export const Validation: StoryObj<Args> = {
  args: { example: "validation" },
  argTypes: { gravity: { table: { disable: true } }, walls: { table: { disable: true } } }
};
export const Invalid: StoryObj<Args> = {
  ...Validation,
  play: async ({ canvas }) => {
    canvas.getByRole("button", { name: "提交" }).click();
    await expect(canvas.getByRole("textbox", { name: "名称" })).toHaveFocus();
    await expect(canvas.getAllByRole("alert")).toHaveLength(4);
  }
};
export const InModal: StoryObj<Args> = {
  args: { example: "grouped", width: 500 },
  render: (args) => usePreview((host) => {
    const modal = new FormModal(host, args);
    const button = new Button(host, { text: "打开设置" });
    button.onClick(() => modal.show());
    return [modal, button];
  })
};
