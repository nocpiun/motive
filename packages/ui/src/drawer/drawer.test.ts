import { afterEach, expect, it } from "vitest";

import { Drawer } from "./drawer";

let drawer: Drawer;

afterEach(() => drawer?.dispose());

it("starts expanded and keeps the same content when toggled", () => {
  drawer = new Drawer(document.body, { title: "Environment" });
  const summary = drawer.element.querySelector("summary");
  const input = document.createElement("input");
  drawer.content.append(input);
  input.value = "9.8";

  expect(summary.textContent).toBe("Environment");
  expect(summary.querySelector("svg").getAttribute("aria-hidden")).toBe("true");
  expect(drawer.expanded).toBe(true);

  summary.click();
  expect(drawer.expanded).toBe(false);
  expect(input.isConnected).toBe(true);

  summary.click();
  expect(drawer.expanded).toBe(true);
  expect(drawer.content.querySelector("input")).toBe(input);
  expect(input.value).toBe("9.8");
});

it("supports an initially collapsed drawer and programmatic changes", () => {
  drawer = new Drawer(document.body, { title: "Ground", expanded: false });
  const { element } = drawer;
  expect(element.open).toBe(false);

  drawer.expanded = true;
  expect(element.open).toBe(true);
  drawer.expanded = false;
  expect(element.open).toBe(false);

  drawer.dispose();
  expect(element.isConnected).toBe(false);
  expect(drawer.content.isConnected).toBe(false);
});
