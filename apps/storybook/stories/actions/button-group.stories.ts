import type { Meta, StoryObj } from "@storybook/html-vite";

import { ButtonGroup, type ButtonGroupOptions } from "@motive/ui";
import { Pause, RotateCw } from "lucide";
import { fn } from "storybook/test";

import { usePreview } from "../preview";
import { buttonVariants, useVariants, variantParameters } from "../variants";

type Args = ButtonGroupOptions & {
	onPause: (paused: boolean) => void
	onReset: () => void
};

function createToolbar(host: HTMLElement, { onPause, onReset, ...options }: Args, icons: boolean) {
	const group = new ButtonGroup(host, options);
	group.addSwitcher(icons ? { icon: Pause, tooltip: "暂停" } : { text: "暂停" }, onPause);
	group.addButton(icons ? { icon: RotateCw, tooltip: "重置" } : { text: "重置" }, onReset);
	return group;
}

const meta = {
	title: "Actions/ButtonGroup",
	args: { disabled: false, variant: "secondary", onPause: fn(), onReset: fn() },
	argTypes: { variant: { control: "select", options: buttonVariants } },
	render: (args) => usePreview((host) => [createToolbar(host, args, true)])
} satisfies Meta<Args>;

export default meta;

export const Variants: StoryObj<Args> = {
	parameters: variantParameters,
	render: ({ onPause, onReset }) => useVariants(buttonVariants, {
		纯文字: { icons: false, disabled: false },
		仅图标: { icons: true, disabled: false },
		禁用: { icons: false, disabled: true }
	}, (host, variant, { icons, disabled }) => createToolbar(host, { variant, disabled, onPause, onReset }, icons))
};

export const Primary: StoryObj<Args> = { args: { variant: "primary" } };
export const Toolbar: StoryObj<Args> = { name: "Secondary" };
export const Success: StoryObj<Args> = { args: { variant: "success" } };
export const Danger: StoryObj<Args> = { args: { variant: "danger" } };
export const Disabled: StoryObj<Args> = { args: { disabled: true } };
