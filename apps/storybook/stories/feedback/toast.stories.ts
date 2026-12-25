import type { Meta, StoryObj } from "@storybook/html-vite";

import { Button, Toast, ToastProvider, type ToastVariant } from "@motive/ui";

import { usePreview } from "../preview";
import { useVariants, variantParameters } from "../variants";

interface Args {
  title: string
  text: string
  variant: ToastVariant
  delay: number
}

const variants: ToastVariant[] = ["secondary", "success", "danger"];
const examples = {
  secondary: { title: "实验", text: "模拟已暂停" },
  success: { title: "设置", text: "保存成功" },
  danger: { title: "导入失败", text: "请检查文件格式" }
};

const meta = {
  title: "Feedback/Toast",
  args: { ...examples.success, variant: "success", delay: 3000 },
  argTypes: { variant: { control: "select", options: variants } },
  render: ({ title, text, delay, variant }) => usePreview((host) => {
    const provider = new ToastProvider("关闭");
    const button = new Button(host, { text: "显示通知" });
    button.onClick(() => provider.showTitleToast(title, text, delay, variant));
    return [button, provider];
  })
} satisfies Meta<Args>;

export default meta;

export const Variants: StoryObj<Args> = {
  parameters: variantParameters,
  render: () => useVariants(variants, { 仅正文: false, 带标题: true }, (host, variant, showTitle) => {
    const { title, text } = examples[variant];
    const reopen = new Button(host, { text: "重新显示" });
    const toast = new Toast(host, {
      variant,
      title: showTitle ? title : undefined,
      text,
      closeLabel: "关闭",
      onClose: () => host.replaceChildren(reopen.element)
    });
    host.replaceChildren(toast.element);
    reopen.onClick(() => host.replaceChildren(toast.element));
    return [toast, reopen];
  })
};

export const Secondary: StoryObj<Args> = { args: { ...examples.secondary, variant: "secondary" } };
export const Default: StoryObj<Args> = { name: "Success" };
export const ErrorMessage: StoryObj<Args> = {
  name: "Danger",
  args: { ...examples.danger, variant: "danger" }
};
