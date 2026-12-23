import type { Meta, StoryObj } from "@storybook/html-vite";

import { Input, type InputOptions } from "@motive/ui";
import { fn } from "storybook/test";

import { usePreview } from "../preview";
import { controlStates, useVariants, variantParameters } from "../variants";

type Args = InputOptions & {
	onInput: (value: string) => void
	onDidChange: (value: string) => void
};

const meta = {
	title: "Forms/Input",
	args: {
		type: "text", placeholder: "输入名称", defaultValue: "", disabled: false, readOnly: false,
		width: 200, onInput: fn(), onDidChange: fn()
	},
	argTypes: {
		type: { control: "radio", options: ["text", "number"] },
		minValue: { control: "number", if: { arg: "type", eq: "number" } },
		maxValue: { control: "number", if: { arg: "type", eq: "number" } },
		maxLength: { control: "number", if: { arg: "type", eq: "text" } }
	},
	render: ({ onInput, onDidChange, ...options }) => usePreview((host) => {
		const input = new Input(host, options);
		input.onInput(onInput);
		input.onDidChange(onDidChange);
		return [input];
	})
} satisfies Meta<Args>;

export default meta;

export const Variants: StoryObj<Args> = {
	parameters: variantParameters,
	render: ({ onInput, onDidChange }) => useVariants(["text", "number"], controlStates, (host, type, state) => {
		const input = new Input(host, { type, defaultValue: type === "number" ? "9.8" : "小球 A", ...state });
		input.element.setAttribute("aria-label", type === "number" ? "重力加速度" : "名称");
		input.onInput(onInput);
		input.onDidChange(onDidChange);
		return input;
	})
};

export const Text: StoryObj<Args> = {};
export const Numeric: StoryObj<Args> = { args: { type: "number", minValue: 0, defaultValue: "9.8", placeholder: "m/s²" } };
export const ReadOnly: StoryObj<Args> = { args: { defaultValue: "小球 A", readOnly: true } };
export const Disabled: StoryObj<Args> = { args: { defaultValue: "小球 A", disabled: true } };
