import type { Meta, StoryObj } from "@storybook/html-vite";

interface Args {
	text: string
	size: number
}

const meta = {
	title: "Foundations/Typography",
	args: { text: "物理实验 · Motive   g = 9.8 m/s²", size: 18 },
	argTypes: { size: { control: { type: "range", min: 12, max: 36 } } },
	render: ({ text, size }) => {
		const list = document.createElement("div");
		for(const family of ["var(--mt-fonts)", "NotoSans-Medium", "NotoSans-SC", "NotoSans-SC-Medium", "FiraCode"]) {
			const label = document.createElement("small");
			label.textContent = family;
			label.style.color = "var(--mt-foreground-secondary)";
			const sample = document.createElement("p");
			sample.textContent = text;
			sample.style.fontFamily = family + ", var(--mt-fonts)";
			sample.style.fontSize = `${size}px`;
			sample.style.margin = "4px 0 24px";
			list.append(label, sample);
		}
		return list;
	}
} satisfies Meta<Args>;

export default meta;

export const Samples: StoryObj<Args> = {};
