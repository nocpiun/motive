import type { Meta, StoryObj } from "@storybook/html-vite";

import { Button, type ButtonOptions } from "@motive/ui";
import { Check, Plus, Settings, Trash2 } from "lucide";
import { fn } from "storybook/test";

import { usePreview } from "../preview";
import { buttonVariants, useVariants, variantParameters } from "../variants";

const icons = { none: undefined, check: Check, plus: Plus, settings: Settings, trash: Trash2 };
const examples = {
	primary: { text: "新建", icon: "plus" },
	secondary: { text: "设置", icon: "settings" },
	success: { text: "保存", icon: "check" },
	danger: { text: "删除", icon: "trash" }
} as const;

type Args = Pick<ButtonOptions, "text" | "variant" | "disabled" | "tooltip"> & {
	icon: keyof typeof icons
	onClick: (event: MouseEvent) => void
};

const meta = {
	title: "Actions/Button",
	args: { ...examples.primary, variant: "primary", disabled: false, tooltip: "", onClick: fn() },
	argTypes: {
		variant: { control: "select", options: buttonVariants },
		icon: { control: "select", options: Object.keys(icons) }
	},
	render: ({ icon, onClick, ...options }) => usePreview((host) => {
		const button = new Button(host, { ...options, icon: icons[icon] });
		button.onClick(onClick);
		return [button];
	})
} satisfies Meta<Args>;

export default meta;

export const Variants: StoryObj<Args> = {
	parameters: variantParameters,
	render: ({ onClick }) => useVariants(buttonVariants, {
		纯文字: { icon: false, label: true, disabled: false },
		图标与文字: { icon: true, label: true, disabled: false },
		仅图标: { icon: true, label: false, disabled: false },
		禁用: { icon: true, label: true, disabled: true }
	}, (host, variant, { icon, label, disabled }) => {
		const example = examples[variant];
		const button = new Button(host, {
			variant, disabled, icon: icon ? icons[example.icon] : undefined,
			text: label ? example.text : undefined, tooltip: label ? undefined : example.text
		});
		button.onClick(onClick);
		return button;
	})
};

export const Default: StoryObj<Args> = { name: "Primary" };
export const Secondary: StoryObj<Args> = { args: { ...examples.secondary, variant: "secondary" } };
export const Success: StoryObj<Args> = { args: { ...examples.success, variant: "success" } };
export const Danger: StoryObj<Args> = { args: { ...examples.danger, variant: "danger" } };
export const IconOnly: StoryObj<Args> = { args: { text: "", icon: "settings", tooltip: "设置", variant: "secondary" } };
export const Disabled: StoryObj<Args> = { args: { disabled: true } };
