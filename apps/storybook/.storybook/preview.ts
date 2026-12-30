import type { Preview } from "@storybook/html-vite";

import "@motive/ui/style.css";

const preview: Preview = {
  parameters: { layout: "centered" },
  globalTypes: {
    theme: {
      description: "界面主题",
      toolbar: {
        icon: "contrast",
        items: [
          { value: "light", title: "浅色" },
          { value: "dark", title: "深色" }
        ],
        dynamicTitle: true
      }
    }
  },
  initialGlobals: { theme: "light" },
  decorators: [
    (story, { globals }) => {
      document.documentElement.dataset.theme = globals.theme;
      return story();
    }
  ]
};

export default preview;
