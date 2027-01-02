import { afterEach, expect, it } from "vitest";

import { defaultLayout, loadLayout, saveLayout } from "./layout";
import { movePanel } from "./panel-move";

const key = "motive:workbench-layout:v1";

afterEach(() => localStorage.removeItem(key));

it("splits a panel into a tab and keeps the remaining group accessible", () => {
  const initial = defaultLayout();
  const groups = movePanel(initial, { id: "scene", tab: false }, {
    side: "left",
    tab: true,
    index: 1
  });

  expect(groups.tabs).toEqual([["snapshots"], ["scene"], ["library"]]);
  expect(groups.view).toBe("scene");
  expect(initial.tabs).toEqual([["scene", "snapshots"], ["library"]]);

  const joined = movePanel(groups, { id: "snapshots", tab: true }, {
    side: "left",
    index: 1
  });
  expect(joined.tabs).toEqual(initial.tabs);
  expect(joined.view).toBe("scene");
});

it("moves a tab as a group and falls back to an adjacent tab", () => {
  const scene = { id: "scene", tab: true } as const;
  const groups = movePanel(defaultLayout(), scene, { side: "left", tab: true, index: 2 });
  expect(groups.tabs).toEqual([["library"], ["scene", "snapshots"]]);

  const right = movePanel(groups, scene, { side: "right", index: 1 });
  expect(right.view).toBe("library");
  expect(right.rightTabs[0]).toEqual(["properties", "scene", "snapshots", "observation"]);

  const empty = movePanel(right, { id: "library", tab: false }, {
    side: "right",
    index: 0
  });
  expect(empty.tabs).toEqual([]);
  expect(empty.view).toBeNull();

  const restored = movePanel(empty, { id: "library", tab: false }, {
    side: "left",
    index: 0
  });
  expect(restored).toEqual(right);
});

it("adjusts the insertion point when moving within the same stack", () => {
  const layout = defaultLayout();
  const source = { id: "properties", tab: false } as const;
  const down = movePanel(layout, source, { side: "right", index: 2 });
  expect(down.rightTabs[0]).toEqual(["observation", "properties"]);

  const up = movePanel(down, source, { side: "right", index: 0 });
  expect(up.rightTabs[0]).toEqual(layout.rightTabs[0]);

  const left = movePanel(up, { id: "scene", tab: false }, { side: "left", index: 2 });
  expect(left.tabs[0]).toEqual(["snapshots", "scene"]);
  expect(left.view).toBe("snapshots");
});

it("loads older preferences and rejects duplicate, missing or fixed panels", () => {
  localStorage.setItem(key, JSON.stringify({ view: "library", sizes: { controls: 120 } }));
  const original = loadLayout();
  expect(original.view).toBe("library");
  expect(original.sizes.controls).toBe(120);

  const invalid = [
    ["properties"],
    ["scene", "observation"],
    ["controls", "properties"]
  ];
  for(const rightPanels of invalid) {
    localStorage.setItem(key, JSON.stringify({ ...original, rightTabs: [rightPanels, ["templates"]] }));
    expect(loadLayout()).toEqual(original);
  }

  const custom = movePanel(original, { id: "properties", tab: false }, {
    side: "left",
    tab: true,
    index: 1
  });
  saveLayout({ ...original, ...custom });
  expect(loadLayout()).toEqual({ ...original, ...custom });
});

it("preserves a custom right stack when migrating to two tab bars", () => {
  localStorage.setItem(key, JSON.stringify({
    tabs: [["scene"], ["library", "properties"]],
    view: "library",
    rightPanels: ["observation", "snapshots"]
  }));
  const layout = loadLayout();
  expect(layout.rightTabs).toEqual([["observation", "snapshots"], ["templates"]]);
  expect(layout.rightView).toBe("observation");
  expect(layout.view).toBe("library");

  const moved = movePanel(layout, { id: "scene", tab: false }, {
    side: "right",
    tab: true,
    index: 1
  });
  expect(moved.rightTabs[1]).toEqual(["scene"]);
  expect(moved.rightView).toBe("scene");
  expect(moved.view).toBe("library");
});
