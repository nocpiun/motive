import type { Meta, StoryObj } from "@storybook/html-vite";

import "./colors.css";

const meta = {
  title: "Foundations/Colors",
  parameters: { layout: "padded" }
} satisfies Meta;

export default meta;

export const Palette: StoryObj = {
  render: () => {
    const styles = getComputedStyle(document.documentElement);
    const palette = document.createElement("div");
    palette.className = "palette";
    const shades = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
    const families = Array.from(styles)
      .filter((name) => /^--tw-color-.+-50$/.test(name))
      .map((name) => name.slice("--tw-color-".length, -3))
      .sort();

    const cell = (text: string) => {
      const element = document.createElement("span");
      element.textContent = text;
      palette.append(element);
      return element;
    };
    cell("Color");
    for(const shade of shades) {
      cell(String(shade));
    }
    for(const family of families) {
      cell(family);
      for(const shade of shades) {
        const name = `--tw-color-${family}-${shade}`;
        const value = styles.getPropertyValue(name).trim();
        const swatch = cell(value);
        swatch.title = name;
        swatch.style.backgroundColor = value;
        swatch.style.color = (
          Number.parseInt(value.slice(1, 3), 16) * .299
            + Number.parseInt(value.slice(3, 5), 16) * .587
            + Number.parseInt(value.slice(5, 7), 16) * .114 > 145
          ? "#111"
          : "#fff"
        );
      }
    }
    return palette;
  }
};
