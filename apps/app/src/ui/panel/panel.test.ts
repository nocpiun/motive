import type { Render } from "@/simulator/render/render";

import { Box, Circle } from "lucide";
import { describe, expect, it, vi } from "vitest";

import { Panel } from "./panel";

describe("panel-component-tests", () => {
  const panel = new Panel(document.body);

  it("panel-properties", () => {
    expect(panel.element.classList.contains("panel")).toBeTruthy();
    expect(panel.element.querySelectorAll(".panel-toolbar button")).toHaveLength(10);
  });

  it("panel-dispose", () => {
    panel.dispose();

    expect(panel.element).toBeNull();
  });
});

it("keeps placement and dragging exclusive and detaches shortcuts on disposal", () => {
  const setMouseMode = vi.fn();
  const renderer = { isPaused: false, setMouseMode } as unknown as Render;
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

  panel.dispose();
  document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "1" }));
  expect(selected).toHaveBeenCalledTimes(1);
  expect(ball.element).toBeNull();
  expect(block.element).toBeNull();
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
