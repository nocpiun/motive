import type { Meta, StoryObj } from "@storybook/html-vite";

interface Args {
  text: string
  size: number
  weight: number
  codeWeight: number
}

const meta = {
  title: "Foundations/Typography",
  args: { text: "物理实验 · Motive   g = 9.8 m/s²", size: 18, weight: 400, codeWeight: 400 },
  argTypes: {
    size: { control: { type: "range", min: 12, max: 36 } },
    weight: { control: { type: "range", min: 100, max: 900 } },
    codeWeight: { control: { type: "range", min: 300, max: 800 } }
  },
  render: ({ text, size, weight, codeWeight }) => {
    const list = document.createElement("div");
    const faces = [
      { name: "Noto Sans CJK SC", family: "var(--mt-fonts)", weight, style: "normal" },
      { name: "Google Sans Code", family: "var(--mt-fonts-mono)", weight: codeWeight, style: "normal" },
      { name: "Google Sans Code Italic", family: "var(--mt-fonts-mono)", weight: codeWeight, style: "italic" }
    ];
    for(const face of faces) {
      const label = document.createElement("small");
      label.textContent = `${face.name} · ${face.weight}`;
      label.style.color = "var(--mt-foreground-secondary)";
      const sample = document.createElement("p");
      sample.textContent = text;
      sample.style.fontFamily = face.family;
      sample.style.fontWeight = String(face.weight);
      sample.style.fontStyle = face.style;
      sample.style.fontSize = `${size}px`;
      sample.style.margin = "4px 0 24px";
      list.append(label, sample);
    }
    return list;
  }
} satisfies Meta<Args>;

export default meta;

export const Samples: StoryObj<Args> = {};
export const Light: StoryObj<Args> = { args: { weight: 300, codeWeight: 300 } };
export const Bold: StoryObj<Args> = { args: { weight: 700, codeWeight: 700 } };
