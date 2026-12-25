import type { Render } from "@/simulator/render/render";

import { Box, Circle } from "lucide";
import { describe, expect, it, vi } from "vitest";

import { Emitter } from "@motive/core";

import { Panel } from "./panel";

describe("panel-component-tests", () => {
  const panel = new Panel(document.body);

  it("panel-properties", () => {
    expect(panel.element.classList.contains("panel")).toBeTruthy();
  });

  it("panel-dispose", () => {
    panel.dispose();

    expect(panel.element).toBeNull();
  });
});

it("keeps placement and dragging exclusive and detaches shortcuts on disposal", () => {
  const frames = new Emitter<{ fps: number }>();
  const setMouseMode = vi.fn();
  const renderer = { isPaused: false, onRender: frames.event, setMouseMode } as unknown as Render;
  const panel = new Panel(document.body);
  const ball = panel.addObjectSwitcher(
    "ball",
    "Ball",
    Circle,
    false,
    true
  );
  const block = panel.addObjectSwitcher("block", "Block", Box);
  const selected = vi.fn();
  panel.onSelectedObjectChange(selected);
  panel.linkRenderer(renderer);
  panel.linkRenderer(renderer);

  const mouse = panel.element.querySelector<HTMLButtonElement>(".panel-toolbar .switcher");
  mouse.click();
  expect(setMouseMode).toHaveBeenLastCalledWith(true);
  expect(ball.value).toBe(false);
  document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "2", isComposing: true }));
  expect(block.value).toBe(false);
  document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "2" }));
  expect(setMouseMode).toHaveBeenLastCalledWith(false);
  expect(mouse.getAttribute("aria-pressed")).toBe("false");
  expect(block.value).toBe(true);
  block.element.click();
  expect(block.value).toBe(true);
  expect(selected.mock.calls).toEqual([["block"]]);

  const newFrames = new Emitter<{ fps: number }>();
  panel.linkRenderer({ ...renderer, onRender: newFrames.event } as Render);
  frames.fire({ fps: 12 });
  expect(panel.element.textContent).not.toContain("12.00");
  newFrames.fire({ fps: 30 });
  expect(panel.element.textContent).toContain("30.00");

  panel.dispose();
  newFrames.fire({ fps: 60 });
  newFrames.dispose();
  document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "1" }));
  frames.fire({ fps: 60 });
  expect(selected).toHaveBeenCalledTimes(1);
  expect(ball.element).toBeNull();
  expect(block.element).toBeNull();
  frames.dispose();
});

it("releases global shortcuts on disposal", () => {
  const add = vi.spyOn(document.body, "addEventListener");
  const remove = vi.spyOn(document.body, "removeEventListener");
  try {
    const panel = new Panel(document.body);
    panel.dispose();
    const shortcuts = add.mock.calls.filter(([name]) => name === "keydown");
    expect(shortcuts.length).toBeGreaterThan(0);
    for(const [name, fn] of shortcuts) {
      expect(remove).toHaveBeenCalledWith(name, fn);
    }
  } finally {
    add.mockRestore();
    remove.mockRestore();
  }
});

it("can display FPS and version in the workbench without moving any controls", () => {
  const statusTarget = document.createElement("div");
  const frames = new Emitter<{ fps: number }>();
  const panel = new Panel(document.body, { statusTarget });
  panel.linkRenderer({ isPaused: false, onRender: frames.event } as Render);
  frames.fire({ fps: 48 });
  expect(statusTarget.textContent).toContain("FPS: 48.00");
  expect(statusTarget.children).toHaveLength(2);
  expect(panel.element.querySelectorAll(".panel-toolbar button")).toHaveLength(10);
  panel.dispose();
  expect(statusTarget.children).toHaveLength(0);
  frames.dispose();
});
