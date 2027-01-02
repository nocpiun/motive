import type { SceneManager } from "@/simulator/scene/scene-manager";

import {
  afterEach,
  beforeEach,
  expect,
  it,
  vi
} from "vitest";

import { $ } from "@/common/i18n";
import { Settings } from "@/common/settings";
import { createSceneManager } from "@/simulator/create-scene-manager";
import { objectTools } from "@/ui/object-tools";

import { loadLayout, sidebars } from "./layout";
import { Workbench } from "./workbench";

const key = "motive:workbench-layout:v1";
const hitTest = document.elementFromPoint;
let view: Workbench;
let scenes: SceneManager;

beforeEach(() => {
  scenes = createSceneManager();
});

function resize(width: number) {
  vi.stubGlobal("innerWidth", width);
  window.dispatchEvent(new Event("resize"));
}

function startDrag(source: string, destination: string) {
  const { element } = view;
  element.setPointerCapture = vi.fn();
  element.hasPointerCapture = () => true;
  element.releasePointerCapture = vi.fn();
  document.elementFromPoint = () => element.querySelector(destination);

  element.querySelector(source).dispatchEvent(new PointerEvent("pointerdown", {
    bubbles: true,
    pointerId: 1
  }));
  pointer("pointermove");
}

function pointer(type: string, clientY = 50) {
  window.dispatchEvent(new PointerEvent(type, {
    pointerId: 1,
    clientX: 50,
    clientY
  }));
}

afterEach(() => {
  view?.dispose();
  scenes.dispose();
  document.elementFromPoint = hitTest;
  vi.unstubAllGlobals();
  localStorage.removeItem(key);
});

it("reopens scenes from the tree and keeps the canvas and controls mounted", () => {
  resize(1440);
  view = new Workbench(document.body, scenes);
  const { element, canvasHost, controlHost, sceneTabs } = view;
  const empty = element.querySelector<HTMLElement>(".wb-no-scene");
  const close = () => {
    sceneTabs.element.querySelector<HTMLButtonElement>(".scene-tab .button").click();
  };
  const firstBranch = element.querySelector<HTMLDetailsElement>(".wb-scenes details");
  firstBranch.open = false;

  sceneTabs.open();
  const [first, second] = element.querySelectorAll<HTMLButtonElement>(
    ".wb-scenes button.tree-row"
  );
  expect(second.getAttribute("aria-current")).toBe("true");
  expect(firstBranch.closest("ul").hidden).toBe(true);
  close();
  close();
  expect(sceneTabs.current).toBeNull();
  expect(element.querySelector(".wb-scenes [aria-current]")).toBeNull();
  expect(empty.hidden).toBe(false);
  expect(canvasHost.getAttribute("aria-hidden")).toBe("true");
  expect(controlHost.hasAttribute("inert")).toBe(true);

  expect(empty.querySelector(".wb-empty-logo")).toBeTruthy();
  const actions = Array.from(empty.querySelectorAll("button"));
  expect(actions.map((button) => button.textContent)).toEqual([
    $("workbench.new-scene"),
    $("workbench.new-template")
  ]);
  second.click();
  expect(sceneTabs.current).toBe(2);
  expect(empty.hidden).toBe(true);
  expect(controlHost.hasAttribute("inert")).toBe(false);
  expect(canvasHost.getAttribute("aria-hidden")).toBe("false");
  expect(element.querySelector(".wb-canvas")).toBe(canvasHost);
  expect(element.querySelector(".wb-controls")).toBe(controlHost);

  first.click();
  expect(sceneTabs.current).toBe(1);
  expect(first.getAttribute("aria-current")).toBe("true");
  expect(firstBranch.closest("ul").hidden).toBe(false);
  expect(firstBranch.open).toBe(false);
  expect(element.querySelectorAll(".wb-scenes button.tree-row")).toHaveLength(2);
});

it("keeps the canvas and legacy controls mounted through view changes, resizing and folding", () => {
  resize(1440);
  view = new Workbench(document.body, scenes);
  const { element, canvasHost, controlHost, statusBar } = view;
  const footer = statusBar.element;
  expect(footer.parentElement).toBe(element);
  expect(element.querySelector(".wb-menu").textContent).not.toContain("Motive");
  expect(element.querySelectorAll("[role=separator]")).toHaveLength(5);
  expect(canvasHost.closest(".wb-middle")).toBe(controlHost.closest(".wb-middle"));
  const [left, right, reset] = element.querySelectorAll<HTMLButtonElement>(".wb-actions button");
  const [scene, library] = element.querySelectorAll<HTMLButtonElement>(".wb-activity [role=tab]");
  expect(scene.getAttribute("aria-selected")).toBe("true");
  library.click();
  // Clicking the current tab again must keep its panel visible.
  library.click();
  expect(scene.getAttribute("aria-selected")).toBe("false");
  expect(library.getAttribute("aria-selected")).toBe("true");
  expect(document.getElementById(library.getAttribute("aria-controls")).hidden).toBe(false);
  const tools = element.querySelectorAll(".wb-library .wb-row");
  expect(Array.from(tools, (tool) => tool.getAttribute("aria-disabled") === "true"))
    .toEqual(objectTools.map((tool) => !!tool.disabled));
  expect(loadLayout().view).toBe("library");
  left.click();
  expect(left.getAttribute("aria-expanded")).toBe("false");
  expect(left.getAttribute("aria-pressed")).toBe("false");
  resize(375);
  right.click();
  expect(canvasHost.closest("[inert]")).toBeTruthy();
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  expect(canvasHost.closest("[inert]")).toBeNull();
  expect(right.getAttribute("aria-expanded")).toBe("false");
  resize(1440);
  expect(left.getAttribute("aria-expanded")).toBe("false");
  expect(right.getAttribute("aria-expanded")).toBe("true");
  reset.click();
  expect(loadLayout().view).toBe("scene");
  expect(scene.getAttribute("aria-selected")).toBe("true");
  expect(library.getAttribute("aria-selected")).toBe("false");
  expect(left.getAttribute("aria-expanded")).toBe("true");
  expect(canvasHost.isConnected && controlHost.isConnected).toBe(true);
  expect(statusBar.element).toBe(footer);
  view.dispose();
  expect(canvasHost.isConnected || controlHost.isConnected).toBe(false);
  expect(statusBar.element).toBeNull();
});

it("moves a live form into a tab and restores its placement on reload and reset", () => {
  resize(1440);
  view = new Workbench(document.body, scenes);
  const { element, controlHost, canvasHost } = view;
  const form = element.querySelector(".wb-properties");
  const input = form.querySelector("input");
  input.value = "3.5";

  startDrag(".wb-properties h2", ".wb-activity");
  pointer("pointerup");
  const tab = element.querySelector<HTMLButtonElement>(".tab[data-panel=properties]");
  expect(tab.getAttribute("aria-selected")).toBe("true");
  expect(document.getElementById(tab.getAttribute("aria-controls")).contains(form)).toBe(true);
  expect(element.querySelector(".wb-secondary .wb-activity button")).toBeTruthy();
  expect(form.querySelector("h2 button")).toBeNull();

  element.querySelector<HTMLButtonElement>(".tab[data-panel=scene]").click();
  tab.click();
  expect(element.querySelector(".wb-properties input")).toBe(input);
  expect(input.value).toBe("3.5");
  expect(element.querySelector(".wb-middle .wb-canvas")).toBe(canvasHost);
  expect(element.querySelector(".wb-middle .wb-controls")).toBe(controlHost);

  view.dispose();
  view = new Workbench(document.body, scenes);
  const restored = view.element.querySelector(".wb-primary .wb-properties");
  expect(restored.closest<HTMLElement>("[role=tabpanel]").hidden).toBe(false);
  view.element.querySelector<HTMLButtonElement>(".wb-actions button:nth-child(3)").click();
  expect(view.element.querySelector(".wb-secondary .wb-properties")).toBe(restored);
  expect(view.element.querySelectorAll("[role=separator]")).toHaveLength(5);
});

it("previews each half of the visible panel and drops at the highlighted position", () => {
  resize(1440);
  view = new Workbench(document.body, scenes);
  const { element } = view;
  const stack = element.querySelector(".wb-secondary .wb-stack");
  const panel = stack.querySelector(".wb-properties");
  const marker = element.querySelector<HTMLElement>(".wb-drop-marker");
  stack.getBoundingClientRect = () => new DOMRect(20, 30, 300, 420);
  panel.getBoundingClientRect = () => new DOMRect(20, -10, 300, 240);

  startDrag(".wb-panel[data-panel=snapshots] h2", ".wb-properties");
  expect(marker.hidden).toBe(false);
  expect(marker.style.left).toBe("20px");
  expect(marker.style.top).toBe("30px");
  expect(marker.style.width).toBe("300px");
  expect(marker.style.height).toBe("100px");

  pointer("pointermove", 160);
  expect(marker.style.top).toBe("130px");
  expect(marker.style.height).toBe("100px");

  pointer("pointerup", 160);
  expect(marker.hidden).toBe(true);
  expect(loadLayout().rightTabs[0]).toEqual(["properties", "snapshots", "observation"]);
});

it("keeps the controls fixed and cancels pending moves without saving them", () => {
  resize(1440);
  view = new Workbench(document.body, scenes);
  const { element } = view;
  const marker = element.querySelector<HTMLElement>(".wb-drop-marker");

  startDrag(".wb-properties h2", ".wb-activity");
  expect(marker.hidden).toBe(false);
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  expect(marker.hidden).toBe(true);
  expect(element.releasePointerCapture).toHaveBeenCalledWith(1);
  pointer("pointerup");

  startDrag(".wb-properties h2", ".wb-primary");
  pointer("pointercancel");
  expect(marker.hidden).toBe(true);

  startDrag(".wb-controls", ".wb-primary");
  expect(element.setPointerCapture).not.toHaveBeenCalled();
  pointer("pointerup");
  startDrag(".wb-properties h2", ".wb-controls");
  expect(marker.hidden).toBe(true);
  pointer("pointerup");
  expect(localStorage.getItem(key)).toBeNull();
});

it("keeps the scene tree expanded or collapsed when switching sidebar tabs", () => {
  resize(1440);
  view = new Workbench(document.body, scenes);
  const tree = view.element.querySelector(".wb-primary .tree");
  const environment = tree.querySelector("details");
  const [scene, library] = view.element.querySelectorAll<HTMLButtonElement>(".wb-activity [role=tab]");
  expect(tree.getAttribute("aria-label")).toBe($("workbench.scene"));
  expect(tree.querySelector("[aria-current=true]").textContent).toBe($("workbench.scene") + " 1");
  expect(environment.querySelector("summary").textContent).toBe($("settings.group.environment"));
  expect(environment.open).toBe(true);
  environment.querySelector("summary").click();
  library.click();
  scene.click();
  expect(view.element.querySelector(".wb-primary .tree")).toBe(tree);
  expect(environment.open).toBe(false);
});

it("preserves the current panel position setting without replacing the canvas", () => {
  const settings = Settings.get();
  const layout = settings.getValue("layout");
  view = new Workbench(document.body, scenes);
  const host = view.canvasHost;
  try {
    settings.setValue("layout", "top");
    expect(host.closest(".split-reversed")).toBeTruthy();
    settings.setValue("layout", "bottom");
    expect(host.closest(".split-reversed")).toBeNull();
    expect(host.isConnected).toBe(true);
  } finally {
    settings.setValue("layout", layout);
  }
});

it("keeps property groups independent when folding an edited form", () => {
  resize(1440);
  view = new Workbench(document.body, scenes);
  const panel = view.element.querySelector(".wb-properties");
  const [environment, ground] = panel.querySelectorAll("details");
  const summary = environment.querySelector("summary");
  const input = environment.querySelector<HTMLInputElement>("[data-field=gravity] input");

  expect(summary.textContent).toBe($("settings.group.environment"));
  expect(ground.querySelector("summary").textContent).toBe($("workbench.ground"));
  expect(environment.open).toBe(true);
  expect(ground.open).toBe(true);

  input.value = "3.5";
  summary.click();
  expect(environment.open).toBe(false);
  expect(ground.open).toBe(true);

  summary.click();
  expect(environment.open).toBe(true);
  expect(environment.querySelector("[data-field=gravity] input")).toBe(input);
  expect(input.valueAsNumber).toBe(3.5);
});

it("edits environment values in the active scene and validates damping", () => {
  resize(1440);
  view = new Workbench(document.body, scenes);
  const { active } = scenes;
  const panel = view.element.querySelector(".wb-properties");
  const input = panel.querySelector<HTMLInputElement>("[data-field=gravity] input");
  const wall = panel.querySelector<HTMLButtonElement>("[role=switch]");
  const damping = panel.querySelector<HTMLInputElement>("[data-field=damping] input");
  expect(input.valueAsNumber).toBe(9.8);
  expect(wall.getAttribute("aria-checked")).toBe("true");

  panel.querySelector<HTMLButtonElement>("[data-field=gravity] button:last-child").click();
  wall.click();
  expect(active.environment.gravity).toBeCloseTo(9.9);
  expect(active.environment.wallMode).toBe(false);
  expect(Settings.get().hasKey("gravity")).toBe(false);

  damping.value = "2";
  damping.dispatchEvent(new Event("change", { bubbles: true }));
  expect(damping.getAttribute("aria-invalid")).toBe("true");
  expect(active.environment.damping).toBe(.9);

  view.sceneTabs.open();
  expect(input.valueAsNumber).toBe(9.8);
  expect(wall.getAttribute("aria-checked")).toBe("true");
  expect(damping.getAttribute("aria-invalid")).toBeNull();

  view.sceneTabs.open(active.id);
  expect(input.valueAsNumber).toBeCloseTo(9.9);
  expect(wall.getAttribute("aria-checked")).toBe("false");
});

it("ignores malformed layout preferences and isolates temporary sidebar choices", () => {
  localStorage.setItem(key, "bad json");
  expect(loadLayout().view).toBe("scene");
  localStorage.setItem(key, JSON.stringify({ sizes: { left: -1, controls: 123 }, view: "unknown" }));
  const layout = loadLayout();
  expect(layout.sizes.left).toBe(240);
  expect(layout.sizes.controls).toBe(123);
  expect(sidebars(1280, layout)).toEqual({ left: true, right: true });
  expect(sidebars(1024, layout)).toEqual({ left: true, right: false });
  expect(sidebars(768, layout, "right")).toEqual({ left: false, right: true });
  expect(sidebars(375, layout)).toEqual({ left: false, right: false });
});
