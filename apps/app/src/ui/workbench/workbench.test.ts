import { afterEach, expect, it, vi } from "vitest";

import { $ } from "@/common/i18n";
import { Settings } from "@/common/settings";
import { objectTools } from "@/ui/object-tools";

import { loadLayout, sidebars } from "./layout";
import { Workbench } from "./workbench";

const key = "motive:workbench-layout:v1";
let view: Workbench;

function resize(width: number) {
  vi.stubGlobal("innerWidth", width);
  window.dispatchEvent(new Event("resize"));
}

afterEach(() => {
  view?.dispose();
  vi.unstubAllGlobals();
  localStorage.removeItem(key);
});

it("keeps the canvas and legacy controls mounted through view changes, resizing and folding", () => {
  resize(1440);
  view = new Workbench(document.body);
  const { element, canvasHost, controlHost } = view;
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
  view.dispose();
  expect(canvasHost.isConnected || controlHost.isConnected).toBe(false);
});

it("keeps the scene tree expanded or collapsed when switching sidebar tabs", () => {
  resize(1440);
  view = new Workbench(document.body);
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
  view = new Workbench(document.body);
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
  view = new Workbench(document.body);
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

it("keeps property edits local and syncs only the settings that change", () => {
  resize(1440);
  const settings = Settings.get();
  const { gravity, wallMode, friction } = settings.getValues();
  view = new Workbench(document.body);
  const panel = view.element.querySelector(".wb-properties");
  const input = panel.querySelector<HTMLInputElement>("[data-field=gravity] input");
  const wall = panel.querySelector<HTMLButtonElement>("[role=switch]");
  const ground = panel.querySelector<HTMLInputElement>("[data-field=friction] input");
  expect(input.valueAsNumber).toBe(gravity);
  expect(wall.getAttribute("aria-checked")).toBe(String(wallMode));
  expect(panel.querySelectorAll(".number-input")).toHaveLength(4);

  panel.querySelector<HTMLButtonElement>("[data-field=gravity] button:last-child").click();
  wall.click();
  expect(input.valueAsNumber).toBeCloseTo(gravity + .1);
  expect(wall.getAttribute("aria-checked")).toBe(String(!wallMode));
  expect(settings.getValues()).toMatchObject({ gravity, wallMode, friction });

  try {
    settings.setValue("friction", friction + .1);
    expect(ground.valueAsNumber).toBeCloseTo(friction + .1);
    expect(input.valueAsNumber).toBeCloseTo(gravity + .1);
    settings.setValue("gravity", gravity + 1);
    expect(input.valueAsNumber).toBe(gravity + 1);
  } finally {
    settings.setValues({ gravity, friction });
  }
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
