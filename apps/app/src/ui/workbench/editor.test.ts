import type { SceneManager } from "@/simulator/scene/scene-manager";

import {
  afterEach,
  beforeEach,
  expect,
  it,
  vi
} from "vitest";

import { Vector } from "@motive/physics";
import { $ } from "@/common/i18n";
import { createSceneManager } from "@/simulator/create-scene-manager";
import { toastProvider } from "@/ui/toast";

import { Workbench } from "./workbench";

let workbench: Workbench;
let scenes: SceneManager;
const objectRow = ".wb-scenes [data-object]";
const properties = ".wb-properties .wb-content:not([hidden])";
const snapshotRow = ".wb-snapshots .wb-list-row > .tree-row";
const addScene = ".scene-tabs > .button";
const templates = ".wb-activity [data-panel=templates]";

beforeEach(() => {
  vi.stubGlobal("innerWidth", 1440);
  scenes = createSceneManager(localStorage);
  workbench = new Workbench(document.body, scenes);
});

afterEach(() => {
  workbench.dispose();
  scenes.dispose();
  toastProvider.closeToast();
  vi.unstubAllGlobals();
  localStorage.clear();
});

function button(selector: string) {
  return workbench.element.querySelector<HTMLButtonElement>(selector);
}

function field(name: string, index = 0) {
  const selector = properties + " [data-field=" + name + "] input";
  return workbench.element.querySelectorAll<HTMLInputElement>(selector)[index];
}

function change(input: HTMLInputElement, value: string) {
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

function command(text: string) {
  const menu = document.querySelectorAll<HTMLElement>(".context-menu-item");
  const item = Array.from(menu).find((entry) => entry.textContent.includes(text));
  expect(item).toBeDefined();
  item.click();
}

function press(key: string, ctrlKey = false, target: HTMLElement = document.body) {
  const event = new KeyboardEvent("keydown", {
    key,
    ctrlKey,
    bubbles: true,
    cancelable: true
  });
  target.dispatchEvent(event);
  return event.defaultPrevented;
}

it("opens a template editor then creates a paused, independent scene from the + menu", () => {
  const source = scenes.active;
  source.add("ball", new Vector(4, 7));
  source.setEnvironment({ gravity: 1.62 });
  source.createSnapshot();
  button(templates).click();
  button(".wb-templates h2 button").click();
  command($("workbench.from-scene"));

  const template = scenes.active;
  expect(template.template).toBe(true);
  expect(template.paused).toBe(true);
  expect(template.snapshots).toHaveLength(0);
  expect(button(templates).getAttribute("aria-selected")).toBe("false");
  expect(button(".wb-snapshots h2 button").disabled).toBe(true);
  expect(field("gravity").value).toBe("1.620");
  change(field("gravity"), "2");
  expect(template.environment.gravity).toBe(2);
  expect(source.environment.gravity).toBe(1.62);

  button(templates).click();
  button(addScene).click();
  expect(scenes.active).toBe(template);
  command(template.name);
  const copy = scenes.active;
  expect(button(templates).getAttribute("aria-selected")).toBe("false");
  expect(copy.name).toBe($("workbench.scene") + " 2");
  expect(copy.template).toBe(false);
  expect(copy.paused).toBe(true);
  expect(copy.capture()).toEqual(template.capture());
  expect(copy.world.time).toBe(0);
  copy.clear();
  expect(template.objects.size).toBe(1);
});

it("protects the built-in template and avoids a picker when it is the only one", () => {
  button(templates).click();
  button(".wb-templates .tree-row").click();
  expect(scenes.active).toBe(scenes.builtIn);
  expect(field("gravity").matches(":disabled")).toBe(true);
  expect(button(".wb-menu nav button:nth-child(4)").disabled).toBe(true);
  const ballTool = button(".wb-library .wb-row");
  expect(ballTool.disabled).toBe(true);
  expect(ballTool.getAttribute("aria-pressed")).toBe("false");

  button(addScene).click();
  expect(document.querySelector(".context-menu")).toBeNull();
  expect(scenes.active.template).toBe(false);
  expect(scenes.active.paused).toBe(false);
  expect(field("gravity").matches(":disabled")).toBe(false);
  expect(ballTool.disabled).toBe(false);
  expect(ballTool.getAttribute("aria-pressed")).toBe("true");
});

it("keeps the tree, labels, paused fields and observed components synchronized", () => {
  const scene = scenes.active;
  const obj = scene.add("ball", new Vector(4.123456, 5.123456));
  obj.body.velocity = new Vector(3, -4);
  const focus = vi.fn();
  scenes.onDidFocus(focus);
  button(objectRow).click();
  expect(scenes.tool).toBe("select");
  expect(scene.selected).toBe(obj);
  expect(button(objectRow).getAttribute("aria-current")).toBe("true");
  button(objectRow).dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
  expect(focus).toHaveBeenCalledWith(obj);
  const values = workbench.element.querySelectorAll(".wb-observation dd");
  expect(Array.from(values, (dd) => dd.textContent)).toEqual([
    "0.000 s",
    "(4.123, 5.123) m",
    "(3.000, -4.000) m/s",
    "5.000 m/s",
    "(0.000, 0.000) m/s²"
  ]);

  for(const key of ["mass", "radius", "x", "y"]) {
    expect(field(key).matches(":disabled")).toBe(true);
  }
  change(field("name"), "Mercury");
  change(field("symbol"), "Hg");
  expect(button(objectRow).textContent).toContain("Mercury");
  expect(obj.symbol).toBe("Hg");
  scene.paused = true;
  expect(field("x").matches(":disabled")).toBe(false);
  change(field("x"), "8.876543");
  expect(field("x").value).toBe("8.877");
  expect(obj.body.position).toEqual(new Vector(8.876543, 5.123456));
  change(field("y", 1), "4.55");
  expect(obj.body.velocity).toEqual(new Vector(3, 4.55));
  press("Escape");
  expect(scene.selected).toBeNull();
  expect(field("gravity").value).toBe("9.800");
});

it("formats equivalent number edits without rounding the model or marking it dirty", () => {
  const scene = scenes.active;
  const gravity = field("gravity");
  change(gravity, "9.8");
  expect(gravity.value).toBe("9.800");
  expect(scenes.isDirty(scene)).toBe(false);

  change(gravity, "1.623456");
  scenes.save(scene);
  change(gravity, "-1");
  expect(gravity.getAttribute("aria-invalid")).toBe("true");
  change(gravity, "1.623456");
  expect(gravity.getAttribute("aria-invalid")).toBeNull();
  expect(gravity.value).toBe("1.623");
  expect(scene.environment.gravity).toBe(1.623456);
  expect(scenes.isDirty(scene)).toBe(false);
});

it("validates object names, masses and sizes and rolls back edits that cannot fit", () => {
  const scene = scenes.active;
  scene.paused = true;
  const obj = scene.add("ball", new Vector(15, 9));
  const other = scene.add("ball", new Vector(1, 1));
  button(objectRow).click();
  change(field("name"), other.name);
  expect(field("name").getAttribute("aria-invalid")).toBe("true");
  expect(obj.name).not.toBe(other.name);
  change(field("name"), "Ball A");
  expect(obj.name).toBe("Ball A");

  for(const value of ["", "0", "-1", "1e-320"]) {
    change(field("mass"), value);
    expect(field("mass").getAttribute("aria-invalid")).toBe("true");
    expect(obj.body.mass).toBe(1);
  }
  change(field("mass"), "2.3");
  expect(obj.body.mass).toBe(2.3);
  expect(field("mass").getAttribute("aria-invalid")).toBeNull();
  change(field("radius"), "6");
  expect(field("radius").value).toBe("0.250");
  expect(document.querySelector(".toast").textContent).toContain($("workbench.does-not-fit"));
  change(field("radius"), "2");
  expect(obj.body.halfWidth).toBe(2);
  expect(obj.body.position).toEqual(new Vector(14, 8));

  const block = scene.add("block", new Vector(3, 6));
  scene.select(block);
  expect(field("radius")).toBeUndefined();
  change(field("width"), "1.5");
  change(field("height"), "2.1");
  expect(block.body.shape).toEqual({ type: "box", width: 1.5, height: 2.1 });
  scene.select(obj);
  expect(field("mass").value).toBe("2.300");
});

it("copies, pastes and deletes objects without hijacking field editing", () => {
  const scene = scenes.active;
  const obj = scene.add("block", new Vector(6, 5));
  button(objectRow).click();
  const name = field("name");
  expect(press("c", true, name)).toBe(false);
  expect(press("Delete", false, name)).toBe(false);
  expect(scenes.canPaste).toBe(false);
  expect(scene.selected).toBe(obj);

  expect(press("c", true)).toBe(true);
  expect(press("v", true)).toBe(true);
  expect(scene.objects.size).toBe(2);
  expect(scene.selected).not.toBe(obj);
  expect(scene.selected.body.position.x).toBe(6.5);
  expect(press("Delete")).toBe(true);
  expect(scene.selected).toBeNull();
  expect(scene.objects.size).toBe(1);
  expect(workbench.element.querySelectorAll(objectRow)).toHaveLength(1);
});

it("keeps the suffix of a pasted long name in the tree and inspector", () => {
  const scene = scenes.active;
  scene.add("ball", new Vector(4, 5));
  button(objectRow).click();
  const name = "a".repeat(64);
  change(field("name"), name);
  scenes.copy();
  const copy = scenes.paste();
  const label = workbench.element.querySelector(objectRow + "[aria-current] span");
  expect(copy.name).toBe(name + " 1");
  expect(field("name").value).toBe(copy.name);
  expect(label.textContent).toBe(copy.name);
});

it("shows the empty hint only when the active scene has no snapshots", () => {
  const scene = scenes.active;
  const hint = workbench.element.querySelector<HTMLElement>(".wb-snapshots .wb-empty");
  expect(hint.hidden).toBe(false);

  const first = scene.createSnapshot("A");
  const second = scene.createSnapshot("B");
  expect(hint.hidden).toBe(true);
  button(addScene).click();
  expect(hint.hidden).toBe(false);

  button(".scene-tab-list [role=tab]").click();
  expect(button(snapshotRow).textContent).toContain("B");
  scene.deleteSnapshot(second.id);
  expect(button(snapshotRow).textContent).toContain("A");
  expect(hint.hidden).toBe(true);
  scene.deleteSnapshot(first.id);
  expect(hint.hidden).toBe(false);
});

it("stores the live state and every snapshot on Ctrl+S but not later edits", () => {
  const scene = scenes.active;
  const create = button(".wb-snapshots h2 button");
  scene.add("ball", new Vector(3, 5));
  create.click();
  scene.simulation.advance(.1);
  scene.setEnvironment({ gravity: 1.62 });
  create.click();
  expect(scene.paused).toBe(false);
  expect(button(snapshotRow).textContent).toContain($("workbench.snapshot") + " 2");
  const dirty = () => workbench.element.querySelectorAll("[data-dirty]");
  expect(dirty()).toHaveLength(2);
  expect(press("s", true)).toBe(true);
  expect(dirty()).toHaveLength(0);
  const saved = scene.capture();
  scene.simulation.advance(.1);
  expect(dirty()).toHaveLength(0);
  workbench.element.querySelectorAll<HTMLButtonElement>(snapshotRow)[1].click();
  expect(scene.paused).toBe(true);
  expect(field("gravity").value).toBe("9.800");
  expect(dirty()).toHaveLength(2);
  scene.reset();
  expect(scene.capture()).toEqual(saved);

  scene.clear();
  workbench.dispose();
  scenes.dispose();
  scenes = createSceneManager(localStorage);
  workbench = new Workbench(document.body, scenes);
  expect(scenes.active.id).not.toBe(scene.id);
  button(".wb-scenes .wb-list-row > button").click();
  expect(scenes.active.capture()).toEqual(saved);
  expect(scenes.active.paused).toBe(true);
  expect(workbench.element.querySelectorAll(snapshotRow)).toHaveLength(2);
  expect(button(snapshotRow).textContent).toContain($("workbench.snapshot") + " 2");
});

it("offers both creation paths after closing all tabs without discarding the scene", () => {
  const original = scenes.active;
  const close = () => button(".scene-tab .button").click();
  close();
  const empty = ".wb-no-scene ";
  button(empty + "button:last-child").click();
  const template = scenes.active;
  expect(template.template).toBe(true);
  expect(template.readOnly).toBe(false);
  expect(scenes.get(original.id)).toBe(original);
  close();
  button(empty + "button").click();
  command(template.name);
  expect(scenes.active.template).toBe(false);
  expect(scenes.active.id).not.toBe(original.id);
  expect(scenes.active.paused).toBe(false);
});

it("offers duplication only in the template menu", () => {
  button(".wb-scenes .wb-list-row .button").click();
  const duplicate = $("workbench.duplicate");
  expect(document.querySelector(".context-menu").textContent).not.toContain(duplicate);
  button(templates).click();
  button(".wb-templates .wb-list-row .button").click();
  command(duplicate);
  expect(scenes.active.template).toBe(true);
  expect(scenes.active.readOnly).toBe(false);
  expect(scenes.scenes).toHaveLength(1);
});

it("switches visible sidebar tabs on selection without expanding hidden panels", () => {
  const scene = scenes.active;
  const obj = scene.add("ball", new Vector(7, 4));
  const library = button(".wb-primary .tab[data-panel=library]");
  const propertiesTab = button(".wb-secondary .tab[data-panel=properties]");
  const right = button(".wb-actions [data-sidebar=right]");
  library.click();
  button(templates).click();
  scene.select(obj);
  expect(library.getAttribute("aria-selected")).toBe("false");
  expect(propertiesTab.getAttribute("aria-selected")).toBe("true");

  library.click();
  button(templates).click();
  scene.select(obj);
  expect(library.getAttribute("aria-selected")).toBe("false");
  expect(propertiesTab.getAttribute("aria-selected")).toBe("true");

  scene.select(null);
  button(templates).click();
  right.click();
  scene.select(obj);
  expect(right.getAttribute("aria-expanded")).toBe("false");
  right.click();
  expect(button(templates).getAttribute("aria-selected")).toBe("true");
});

it("reveals the selected row only when the scene tree can be shown", () => {
  const scene = scenes.active;
  const obj = scene.add("ball", new Vector(3, 4));
  const row = button(objectRow);
  const left = button(".wb-actions [data-sidebar=left]");
  row.scrollIntoView = vi.fn();

  button(".wb-primary .tab[data-panel=library]").click();
  scene.select(obj);
  expect(row.scrollIntoView).toHaveBeenCalledOnce();
  left.click();
  scene.select(obj);
  expect(row.scrollIntoView).toHaveBeenCalledOnce();
  expect(left.getAttribute("aria-expanded")).toBe("false");

  left.click();
  scene.select(obj);
  expect(row.scrollIntoView).toHaveBeenCalledTimes(2);
});

it("warns before leaving only while manual changes remain, even in closed tabs", () => {
  const leave = () => {
    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  };

  const first = scenes.active;
  expect(leave()).toBe(false);
  first.add("ball", new Vector(1, 3));
  expect(leave()).toBe(true);
  press("s", true);
  first.simulation.advance(.1);
  expect(leave()).toBe(false);

  first.createSnapshot();
  button(".scene-tab .button").click();
  expect(scenes.active).toBeNull();
  expect(leave()).toBe(true);
  scenes.remove(first);
  expect(leave()).toBe(false);

  const template = scenes.create({ template: true });
  template.setEnvironment({ gravity: 2 });
  expect(leave()).toBe(false);
  scenes.create().setEnvironment({ gravity: 3 });
  expect(leave()).toBe(true);
  workbench.dispose();
  expect(leave()).toBe(false);
});
