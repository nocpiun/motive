import * as PIXI from "pixi.js";
import {
  afterEach,
  describe,
  expect,
  it,
  vi
} from "vitest";

import { Canvas } from "./canvas";

describe("canvas-component-tests", () => {
  const canvas = new Canvas(document.body);

  it("canvas-properties", () => {
    expect(canvas.element.classList.contains("motive-canvas-container")).toBeTruthy();
  });

  it("canvas-dispose", () => {
    canvas.dispose();

    expect(canvas.element).toBeNull();
  });
});

describe("canvas ownership", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("releases canvas subscriptions including click and refresh", () => {
    const instance = new Canvas(document.body);
    const events = [instance.onLoad, instance.onResize, instance.onClick, instance.onRefresh];
    instance.dispose();
    instance.dispose();
    for(const subscribe of events) {
      expect(() => subscribe(vi.fn())).toThrow();
    }
  });

  it("destroys a Pixi app that finishes initializing after its canvas closes", async () => {
    vi.stubEnv("MODE", "development");
    const init = vi.spyOn(PIXI.Application.prototype, "init").mockImplementation(async function(this: PIXI.Application) {
      Object.assign(this, { renderer: { off: vi.fn() } });
    });
    const destroy = vi.spyOn(PIXI.Application.prototype, "destroy").mockImplementation(() => {});
    const instance = new Canvas(document.body);
    instance.dispose();
    expect(init).toHaveBeenCalledTimes(1);
    await Promise.resolve();
    expect(destroy).toHaveBeenCalledTimes(1);
  });
});
