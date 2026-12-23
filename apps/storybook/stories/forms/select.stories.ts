import type { Meta, StoryObj } from "@storybook/html-vite";

import { Select, type SelectOptions } from "@motive/ui";
import { fn } from "storybook/test";

import { usePreview } from "../preview";
import { controlStates, useVariants, variantParameters } from "../variants";

type Args = Omit<SelectOptions, "selections"> & {
	onDidChange: (value: string | null) => void
};

const selections = [
	{ value: "zh-cn", text: "简体中文 (中国大陆)" },
	{ value: "zh-tw", text: "繁體中文 (台灣)" },
	{ value: "en-us", text: "English (US)" }
];

const meta = {
	title: "Forms/Select",
	args: {
		placeholder: "选择语言", width: 220, readOnly: false, disabled: false, onDidChange: fn()
	},
	argTypes: { defaultValue: { control: "select", options: selections.map(({ value }) => value) } },
	render: ({ onDidChange, ...options }) => usePreview((host) => {
		const select = new Select(host, { ...options, selections });
		select.onDidChange(onDidChange);
		return [select];
	})
} satisfies Meta<Args>;

export default meta;

export const Variants: StoryObj<Args> = {
	parameters: variantParameters,
	render: ({ placeholder, onDidChange }) => useVariants(["placeholder", "selected"], controlStates, (host, row, state) => {
		const select = new Select(host, {
			selections, placeholder, defaultValue: row === "selected" ? "zh-cn" : undefined, ...state
		});
		select.onDidChange(onDidChange);
		return select;
	})
};

export const Placeholder: StoryObj<Args> = {};
export const Selected: StoryObj<Args> = { args: { defaultValue: "zh-cn" } };
export const ReadOnly: StoryObj<Args> = { args: { defaultValue: "zh-cn", readOnly: true } };
export const Disabled: StoryObj<Args> = { args: { defaultValue: "zh-cn", disabled: true } };
