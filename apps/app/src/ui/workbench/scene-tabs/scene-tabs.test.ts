import type { SceneManager } from "@/simulator/scene/scene-manager";

import {
  afterEach,
  beforeEach,
  expect,
  it,
  vi
} from "vitest";

import { $ } from "@/common/i18n";
import { createSceneManager } from "@/simulator/create-scene-manager";

import { SceneTabs } from "./scene-tabs";

let panel: HTMLDivElement;
let tabs: SceneTabs;
let scenes: SceneManager;
let list: HTMLElement;

beforeEach(() => {
  panel = document.createElement("div");
  document.body.append(panel);
  scenes = createSceneManager();
  tabs = new SceneTabs(document.body, panel, scenes);
  list = tabs.element.querySelector("[role=tablist]");
  tabs.open();
});

afterEach(() => {
  tabs.dispose();
  scenes.dispose();
  panel.remove();
});

function labels() {
  return Array.from(list.querySelectorAll<HTMLButtonElement>("[role=tab]"));
}

function closeButton(label: HTMLButtonElement) {
  return label.parentElement.querySelector<HTMLButtonElement>(".button");
}

function press(key: string, reorder = false) {
  document.activeElement.dispatchEvent(new KeyboardEvent("keydown", {
    key,
    bubbles: true,
    ctrlKey: reorder,
    shiftKey: reorder
  }));
}

it("opens numbered tabs without duplicating scenes or replacing the canvas", () => {
  const create = tabs.element.querySelector<HTMLButtonElement>(":scope > button");
  const change = vi.fn();
  tabs.onDidChange(change);
  expect(create.getAttribute("aria-label")).toBe($("workbench.new-scene"));
  create.click();
  const [first, second] = labels();
  expect(second.textContent).toBe($("workbench.scene") + " 2");
  expect(closeButton(second).getAttribute("aria-label")).toContain(second.textContent);
  expect(first.tabIndex).toBe(-1);
  expect(second.tabIndex).toBe(0);
  expect(first.getAttribute("aria-controls")).toBe(panel.id);
  expect(second.getAttribute("aria-controls")).toBe(panel.id);
  expect(panel.getAttribute("aria-labelledby")).toBe(second.id);

  first.click();
  tabs.open(1);
  expect(labels()).toEqual([first, second]);
  expect(change.mock.calls).toEqual([[2], [1]]);
  expect(panel.getAttribute("aria-labelledby")).toBe(first.id);
  expect(first.getAttribute("aria-selected")).toBe("true");
  expect(second.getAttribute("aria-selected")).toBe("false");

  closeButton(second).click();
  expect(change).toHaveBeenCalledTimes(2);
  expect(second.isConnected).toBe(false);
  create.click();
  expect(tabs.current).toBe(3);
});

it("selects the nearest remaining scene and can reopen a closed document", () => {
  tabs.open();
  tabs.open();
  const [first, second, third] = labels();
  second.click();
  closeButton(second).click();
  expect(document.activeElement).toBe(third);
  expect(tabs.current).toBe(3);
  third.dispatchEvent(new MouseEvent("auxclick", { button: 1, bubbles: true }));
  expect(document.activeElement).toBe(first);
  expect(tabs.current).toBe(1);

  press("Delete");
  expect(tabs.current).toBeNull();
  expect(panel.hasAttribute("aria-labelledby")).toBe(false);
  tabs.open(1);
  expect(tabs.current).toBe(1);
  expect(labels()).toHaveLength(1);
  expect(document.activeElement).toBe(labels()[0]);
});

it("navigates and reorders by keyboard without changing the active scene", () => {
  tabs.open();
  tabs.open();
  const [first, second, third] = labels();
  press("ArrowRight");
  expect(document.activeElement).toBe(first);
  press("ArrowLeft");
  expect(document.activeElement).toBe(third);
  press("Home");
  expect(document.activeElement).toBe(first);

  const change = vi.fn();
  tabs.onDidChange(change);
  press("ArrowRight", true);
  expect(labels()).toEqual([second, first, third]);
  expect(document.activeElement).toBe(first);
  expect(change).not.toHaveBeenCalled();
  press("End");
  expect(tabs.current).toBe(3);
});

function pointer(type: string, clientX: number, target: EventTarget = window) {
  target.dispatchEvent(new PointerEvent(type, {
    pointerId: 1,
    bubbles: true,
    clientX,
    clientY: 16
  }));
}

function setupDrag() {
  tabs.open();
  tabs.open();
  const buttons = labels();
  let captured = false;
  list.hasPointerCapture = () => captured;
  list.setPointerCapture = () => { captured = true; };
  list.releasePointerCapture = () => { captured = false; };
  list.getBoundingClientRect = () => new DOMRect(0, 0, 400, 32);
  buttons.forEach((button, index) => {
    const rect = new DOMRect(index * 100, 0, 100, 32);
    button.parentElement.getBoundingClientRect = () => rect;
  });
  return buttons;
}

it("previews a move, survives touch capture transfer and only sorts on release", () => {
  const [first, second, third] = setupDrag();
  const change = vi.fn();
  tabs.onDidChange(change);
  pointer("pointerdown", 120, second);
  pointer("pointermove", 122);
  expect(list.hasPointerCapture(1)).toBe(false);
  pointer("pointermove", 10);
  pointer("lostpointercapture", 10, second);
  expect(first.parentElement.dataset.drop).toBe("before");
  expect(labels()).toEqual([first, second, third]);

  pointer("pointerup", 10);
  expect(labels()).toEqual([second, first, third]);
  expect(document.activeElement).toBe(third);
  expect(change).not.toHaveBeenCalled();
  expect(list.hasPointerCapture(1)).toBe(false);
  expect(list.querySelector("[data-drop], .is-dragging")).toBeNull();
});

it("ignores close button drags and cancels drops outside the tab strip", () => {
  const buttons = setupDrag();
  const first = buttons[0];
  pointer("pointerdown", 80, closeButton(first));
  pointer("pointermove", 300);
  expect(list.hasPointerCapture(1)).toBe(false);
  pointer("pointerup", 300);

  pointer("pointerdown", 30, first);
  pointer("pointermove", 300);
  expect(buttons[2].parentElement.dataset.drop).toBe("after");
  pointer("pointerup", 450);
  expect(labels()).toEqual(buttons);

  pointer("pointerdown", 30, first);
  pointer("pointermove", 300);
  press("Escape");
  pointer("pointerup", 300);
  expect(list.querySelector("[data-drop], .is-dragging")).toBeNull();
  expect(labels()).toEqual(buttons);

  pointer("pointerdown", 30, first);
  pointer("pointermove", 300);
  tabs.dispose();
  expect(list.hasPointerCapture(1)).toBe(false);
  expect(first.isConnected).toBe(false);
});
