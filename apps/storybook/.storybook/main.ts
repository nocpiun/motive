import type { StorybookConfig } from "@storybook/html-vite";

const config = {
  framework: "@storybook/html-vite",
  stories: ["../stories/**/*.stories.ts"],
  storySorts: [{ order: ["Foundations", "Actions", "Forms", "Feedback"] }]
} satisfies StorybookConfig;

export default config;
