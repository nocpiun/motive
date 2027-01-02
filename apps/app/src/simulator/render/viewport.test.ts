// @vitest-environment node
import { expect, it } from "vitest";

import { Viewport } from "./viewport";

const bounds = { width: 16, height: 10 };

it("keeps the point at the cursor stable through zoom and respects the y axis", () => {
  const view = new Viewport(850, 550, bounds);
  expect(view.scale).toBe(50);
  expect(view.toScreen({ x: 0, y: 0 })).toEqual({ x: 25, y: 525 });
  const pointer = { x: 230, y: 170 };
  const point = view.toWorld(pointer);

  view.zoomAt(2, pointer);
  expect(view.toScreen(point).x).toBeCloseTo(pointer.x);
  expect(view.toScreen(point).y).toBeCloseTo(pointer.y);
  view.pan(-20, 30);
  expect(view.toScreen(point).x).toBeCloseTo(210);
  expect(view.toScreen(point).y).toBeCloseTo(200);
  view.zoomAt(1000, pointer);
  expect(view.zoom).toBe(16);
  view.zoomAt(.0001);
  expect(view.zoom).toBe(.1);
  view.fit();
  expect(view.toScreen(point).x).toBeCloseTo(pointer.x);
  expect(view.toScreen(point).y).toBeCloseTo(pointer.y);
});

it("preserves the camera center and world geometry across resizes", () => {
  const view = new Viewport(850, 550, bounds);
  view.focus({ x: 2, y: 7 });
  view.zoomAt(2);
  view.resize(654, 404);
  const center = view.toWorld({ x: 327, y: 202 });
  expect(center.x).toBeCloseTo(2);
  expect(center.y).toBeCloseTo(7);
  expect(view.zoom).toBe(2);
  expect(view.bounds).toEqual(bounds);
});

it("snaps both positive and negative coordinates to visible grid intersections", () => {
  const view = new Viewport(850, 550, bounds);
  expect(view.gridStep).toBe(.5);
  expect(view.snap({ x: 1.32, y: -.76 })).toMatchObject({ x: 1.5, y: -1 });
  view.zoomAt(2);
  expect(view.gridStep).toBe(.2);
});
