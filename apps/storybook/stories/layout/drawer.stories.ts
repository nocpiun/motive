import type { Meta, StoryObj } from "@storybook/html-vite";

import { Drawer, type DrawerOptions, Form } from "@motive/ui";

import { usePreview } from "../preview";

const meta = {
  title: "Layout/Drawer",
  args: { title: "实验环境", expanded: true },
  render: (options) => usePreview((host) => {
    host.style.width = "min(284px, 90vw)";
    const drawer = new Drawer(host, options);
    drawer.content.textContent = "重力加速度 9.8 m/s²";
    return [drawer];
  })
} satisfies Meta<DrawerOptions>;

export default meta;

export const Expanded: StoryObj<DrawerOptions> = {};
export const Collapsed: StoryObj<DrawerOptions> = { args: { expanded: false } };

export const PropertyGroups: StoryObj<DrawerOptions> = {
  render: (options) => usePreview((host) => {
    host.style.width = "min(284px, 90vw)";

    const environment = new Drawer(host, options);
    const settings = new Form(environment.content);
    settings.registerList({
      gravity: {
        name: "重力加速度",
        unit: "m/s²",
        controlOptions: { type: "number", minValue: 0, increment: .1 }
      },
      walls: { name: "边界墙", type: "toggle" }
    }, { gravity: 9.8, walls: true });

    const ground = new Drawer(host, { title: "地面" });
    const material = new Form(ground.content);
    material.registerList({
      friction: {
        name: "摩擦系数",
        controlOptions: { type: "number", minValue: 0, increment: .01 }
      }
    }, { friction: .3 });

    return [settings, environment, material, ground];
  })
};
