import type { SceneManager } from "@/simulator/scene/scene-manager";

import {
  afterEach,
  beforeEach,
  expect,
  it,
  vi
} from "vitest";

import { createSceneManager } from "@/simulator/create-scene-manager";

import { Panel } from "./panel";

let scenes: SceneManager;
let panel: Panel;

beforeEach(() => {
  scenes = createSceneManager();
  scenes.activate(scenes.create().id);
  panel = new Panel(document.body, scenes);
});

afterEach(() => {
  panel.dispose();
  scenes.dispose();
});

it("keeps placement and selection exclusive and detaches shortcuts", () => {
  const controls = panel.element.querySelectorAll(".panel-toolbar button");
  expect(controls).toHaveLength(10);
  const mouse = panel.element.querySelector<HTMLButtonElement>(".panel-toolbar .switcher");
  const block = document.getElementById("btn.obj.block");
  mouse.click();
  expect(scenes.tool).toBe("select");
  document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "2", isComposing: true }));
  expect(scenes.tool).toBe("select");
  document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "2" }));
  expect(scenes.tool).toBe("block");
  expect(mouse.getAttribute("aria-pressed")).toBe("false");
  block.click();
  expect(block.getAttribute("aria-pressed")).toBe("true");

  panel.dispose();
  document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "1" }));
  expect(scenes.tool).toBe("block");
  expect(panel.element).toBeNull();
});

it("synchronizes wall and pause controls and blocks template playback", () => {
  const buttons = panel.element.querySelectorAll<HTMLButtonElement>(".panel-toolbar button");
  const [, tree, , wall, reset, pause, step] = buttons;
  const reveal = vi.fn();
  panel.onRevealScene(reveal);
  tree.click();
  expect(reveal).toHaveBeenCalledOnce();

  const scene = scenes.active;
  wall.click();
  expect(scene.world.bounds).toBeNull();
  pause.click();
  step.click();
  expect(scene.world.time).toBeCloseTo(1 / 120);
  const template = scenes.create({ template: true });
  scenes.activate(template.id);
  expect(wall.getAttribute("aria-pressed")).toBe("true");
  expect(wall.disabled).toBe(false);
  expect(pause.disabled && step.disabled && reset.disabled).toBe(true);

  scenes.activate(scenes.builtIn.id);
  expect(wall.disabled).toBe(true);
  scenes.activate(scene.id);
  expect(wall.getAttribute("aria-pressed")).toBe("false");
  expect(pause.disabled || step.disabled || reset.disabled).toBe(false);
  expect(pause.getAttribute("aria-pressed")).toBe("true");
});
