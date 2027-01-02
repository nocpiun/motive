import type { Canvas } from "@/ui/canvas/canvas";

import * as PIXI from "pixi.js";
import { afterEach, describe, expect, it } from "vitest";

import { Emitter } from "@motive/core";
import { Vector } from "@motive/physics";
import { applyTheme, isDarkMode } from "@/common/theme";

import { createSceneManager } from "../create-scene-manager";
import { darkColors, lightColors } from "./colors";
import { Render } from "./render";

interface PointerOptions {
  button?: number
  altKey?: boolean
  shiftKey?: boolean
  timeStamp?: number
}

function pointerEvents(stage: PIXI.Container) {
  const boundary = new PIXI.EventBoundary(stage);
  return (
    type: "pointerdown" | "pointermove" | "pointerup",
    x: number,
    y: number,
    options: PointerOptions = {}
  ) => {
    const event = new PIXI.FederatedPointerEvent(boundary);
    event.global.set(x, y);
    event.pointerId = 1;
    event.button = options.button ?? 0;
    event.timeStamp = options.timeStamp ?? 0;
    event.altKey = !!options.altKey;
    event.shiftKey = !!options.shiftKey;
    stage.emit(type, event);
  };
}

function setup(loadImmediately = true) {
  const load = new Emitter<PIXI.Application>();
  const resize = new Emitter<void>();
  const canvas = {
    width: 1010,
    height: 650,
    element: document.createElement("div"),
    onLoad: load.event,
    onResize: resize.event
  };
  const stage = new PIXI.Container();
  const ticker = new PIXI.Ticker();
  ticker.lastTime = 0;
  const scenes = createSceneManager();
  const first = scenes.create();
  scenes.create();
  scenes.activate(first.id);
  const render = new Render(canvas as Canvas, scenes);
  const add = (type: "ball" | "block", x: number, y: number) => {
    const { viewport, objects } = render.current;
    const obj = scenes.active.add(type, viewport.toWorld({ x, y }));
    return objects.get(obj);
  };
  const init = () => load.fire({
    stage,
    ticker,
    screen: new PIXI.Rectangle(0, 0, canvas.width, canvas.height)
  } as PIXI.Application);
  if(loadImmediately) init();
  const cleanup = () => {
    render.dispose();
    scenes.dispose();
    ticker.destroy();
    stage.destroy();
  };
  cleanups.push(cleanup);
  return {
    init,
    render,
    stage,
    ticker,
    add,
    scenes,
    world: first.world,
    canvas,
    resize
  };
}

const cleanups: (() => void)[] = [];
afterEach(() => {
  for(const cleanup of cleanups.splice(0)) {
    cleanup();
  }
});

describe("Pixi simulation adapter", () => {
  it("recolors live and inactive scenes without restarting the simulation", () => {
    const original = isDarkMode();
    applyTheme(false);
    const { add, scenes, world } = setup();
    try {
      scenes.active.paused = true;
      const ball = add("ball", 120, 100);
      ball.model.applySettings({ name: "A", symbol: "a", mass: 1 });
      scenes.active.step();
      const position = ball.body.position;
      const label = ball.label;
      expect(label.style.fill).toBe(lightColors.label);

      scenes.activate(2);
      const block = add("block", 200, 300);
      applyTheme(true);
      expect(label.style.fill).toBe(darkColors.label);
      expect(block.graphic.context.fillStyle.color).toBe(darkColors.wood);
      const second = add("ball", 250, 200);
      expect(second.graphic.context.fillStyle.color).toBe(darkColors.ink);

      scenes.activate(1);
      expect(ball.graphic.context.fillStyle.color).toBe(darkColors.ink);
      expect(ball.label).toBe(label);
      expect(ball.model.name).toBe("A");
      expect(ball.body.position).toBe(position);
      expect(scenes.active.paused).toBe(true);
      expect(world.time).toBeCloseTo(1 / 120);
      applyTheme(false);
      expect(ball.graphic.context.fillStyle.color).toBe(lightColors.ink);
      expect(block.graphic.context.fillStyle.color).toBe(lightColors.wood);
    } finally {
      applyTheme(original);
    }
  });

  it("keeps objects, time and pause state in their own scenes", () => {
    const {
      add,
      scenes,
      render,
      ticker,
      world
    } = setup();
    const ball = add("ball", 100, 100);
    ball.model.applySettings({ name: "A", symbol: "a", mass: 1 });
    scenes.active.paused = true;
    scenes.active.step();
    const position = ball.body.position;
    const layer = ball.container.parent;

    scenes.activate(2);
    expect(layer.parent).toBeNull();
    expect(Array.from(render.current.objects.values())).toHaveLength(0);
    expect(scenes.active.paused).toBe(false);
    const second = scenes.active.world;
    const block = add("block", 200, 100);
    ticker.update(100);
    expect(second.time).toBeCloseTo(.1);
    expect(world.time).toBeCloseTo(1 / 120);

    scenes.activate(1);
    ticker.update(300);
    expect(scenes.active.world).toBe(world);
    expect(scenes.active.paused).toBe(true);
    expect(Array.from(render.current.objects.values())).toHaveLength(1);
    expect(Array.from(render.current.objects.values())[0]).toBe(ball);
    expect(layer.parent).toBe(render.container);
    expect(ball.model.name).toBe("A");
    expect(ball.body.position).toBe(position);
    expect(second.time).toBeCloseTo(.1);

    scenes.active.clear();
    scenes.activate(2);
    expect(Array.from(render.current.objects.values())[0]).toBe(block);
    expect(scenes.active.paused).toBe(false);
    ticker.update(400);
    expect(second.time).toBeCloseTo(.2);
  });

  it("can change scenes before load and suspend the last closed scene", () => {
    const {
      scenes,
      render,
      init,
      ticker,
      world
    } = setup(false);
    scenes.active.paused = true;
    scenes.activate(2);
    const second = scenes.active.world;
    scenes.activate(null);
    init();
    ticker.update(500);
    expect(render.container.visible).toBe(false);
    expect(second.time).toBe(0);

    scenes.activate(2);
    ticker.update(600);
    expect(render.container.visible).toBe(true);
    expect(second.time).toBeCloseTo(.1);
    scenes.activate(1);
    expect(scenes.active.world).toBe(world);
    expect(scenes.active.paused).toBe(true);
  });

  it("cancels dragging on switch and releases all scenes on disposal", () => {
    const {
      add,
      scenes,
      render,
      stage,
      ticker
    } = setup();
    scenes.tool = "select";
    const boundary = new PIXI.EventBoundary(stage);
    const down = (target: PIXI.Container) => {
      const event = new PIXI.FederatedPointerEvent(boundary);
      event.target = target;
      event.global.set(120, 100);
      event.pointerId = 1;
      event.button = 0;
      stage.emit("pointerdown", event);
      event.global.set(130, 100);
      stage.emit("pointermove", event);
    };

    const ball = add("ball", 120, 100);
    down(ball.container);
    expect(ball.body.held).toBe(true);
    scenes.activate(2);
    expect(scenes.tool).toBe("ball");
    expect(ball.body.held).toBe(false);
    scenes.tool = "select";
    down(ball.container);
    expect(ball.body.held).toBe(false);

    const block = add("block", 120, 100);
    down(block.container);
    expect(block.body.held).toBe(true);
    expect(ticker.count).toBe(1);
    expect(stage.listenerCount("pointerdown")).toBe(1);

    render.dispose();
    expect(block.body.held).toBe(false);
    expect(block.container.destroyed).toBe(true);
    expect(ball.container.destroyed).toBe(true);
    expect(stage.listenerCount("pointerdown")).toBe(0);
    expect(ticker.count).toBe(0);
  });

  it.each([30, 60, 120, 144])("uses elapsed seconds from a real %i Hz ticker", (fps) => {
    const { add, ticker, world } = setup();
    world.gravity = 10;
    const ball = add("ball", 100, 100);
    const text = ball.label;
    for(let i = 1; i <= fps; i++) {
      ticker.update(i * 1000 / fps);
    }

    expect(world.time).toBeCloseTo(1, 10);
    expect(ball.body.velocity.y).toBeCloseTo(-10, 10);
    expect(ball.container.y).toBeCloseTo(402.5, 6);
    expect(ball.label).toBe(text);
  });

  it("can draw, resize and edit a paused scene without advancing it", () => {
    const {
      add,
      scenes,
      render,
      ticker,
      world,
      resize,
      canvas
    } = setup();
    scenes.active.paused = true;
    const block = add("block", 400, 400);
    const position = block.body.position;
    const bounds = world.bounds;
    block.model.applySettings({ name: "M", symbol: "M", mass: 1 });
    scenes.active.createSnapshot();
    ticker.update(100);
    expect(world.time).toBe(0);
    expect(block.container.y).toBe(400);
    canvas.width = 530;
    resize.fire();
    expect(block.body.position).toBe(position);
    expect(world.bounds).toBe(bounds);
    expect(block.container.x).toBeCloseTo(212.5);
    scenes.active.step();
    expect(world.time).toBeCloseTo(1 / 120);
    expect(block.container.y).toBeGreaterThan(362.5);
    scenes.active.reset();
    expect(world.time).toBe(0);
    const restored = scenes.active.objects.get(block.model.id);
    expect(block.container.destroyed).toBe(true);
    expect(render.current.objects.has(restored)).toBe(true);
    expect(restored.body.position).toEqual(position);
    expect(restored.body.velocity).toEqual(Vector.Zero);
    expect(scenes.active.paused).toBe(true);
  });

  it("releases removed objects, pointer listeners and the ticker callback", () => {
    const {
      add,
      scenes,
      render,
      stage,
      world,
      ticker
    } = setup();
    const count = stage.listenerCount("pointermove");
    for(let i = 0; i < 100; i++) {
      add("ball", i * 3, 100);
    }
    const first = Array.from(render.current.objects.values())[0];
    scenes.active.clear();
    expect(first.container.destroyed).toBe(true);
    expect(world.bodies.size).toBe(0);
    expect(stage.listenerCount("pointermove")).toBe(count);
    render.dispose();
    expect(stage.listenerCount("pointermove")).toBe(0);
    expect(stage.listenerCount("pointerup")).toBe(0);
    expect(ticker.count).toBe(0);
  });

  it("supports repeated placement, ignores direct hits and permits overlapping edges", () => {
    const { scenes, stage, world } = setup();
    const pointer = pointerEvents(stage);
    const click = (x: number, y: number) => {
      pointer("pointerdown", x, y);
      pointer("pointerup", x, y);
    };
    const scene = scenes.active;
    click(200, 100);
    click(205, 100);
    expect(scene.objects.size).toBe(1);
    expect(scene.selected).toBeNull();
    expect(scenes.tool).toBe("ball");

    click(218, 100);
    expect(scene.objects.size).toBe(2);
    scenes.tool = "block";
    click(200, 100);
    expect(scene.objects.size).toBe(2);

    scene.toggleView("snap");
    click(24, 100);
    click(990, 100);
    click(120, 24);
    click(120, 626);
    expect(scene.objects.size).toBe(2);
    click(26, 26);
    expect([...world.bodies].at(-1).position).toEqual(new Vector(.25, 9.75));

    scene.setEnvironment({ wallMode: false });
    scene.toggleView("snap");
    click(995, 160);
    expect(scene.objects.size).toBe(4);
    expect([...world.bodies].at(-1).position.x).toBeGreaterThan(16);
  });

  it("applies snapping to centres and bypasses it while Alt is held", () => {
    const { scenes, stage, render } = setup();
    const { viewport } = render.current;
    scenes.active.toggleView("snap");
    const pointer = pointerEvents(stage);
    pointer("pointerdown", 198, 138);
    pointer("pointerdown", 280, 138, { altKey: true });
    const [a, b] = scenes.active.objects.values();
    expect(a.body.position).toEqual(new Vector(3, 8));
    expect(b.body.position).toEqual(viewport.toWorld({ x: 280, y: 138 }));

    scenes.active.paused = true;
    scenes.tool = "select";
    pointer("pointerdown", 280, 138);
    pointer("pointermove", 340, 138);
    expect(b.body.position).toEqual(new Vector(5.5, 8));
    pointer("pointermove", 340, 138, { altKey: true });
    pointer("pointerup", 340, 138, { altKey: true });
    expect(b.body.position.x).toBeCloseTo((340 - 25) / 60);
  });

  it("leaves a clicked body moving but drops a held body at rest after a delay", () => {
    const { add, scenes, stage } = setup();
    const ball = add("ball", 120, 100);
    const velocity = new Vector(4, -3);
    ball.body.velocity = velocity;
    scenes.tool = "select";
    const pointer = pointerEvents(stage);

    pointer("pointerdown", 120, 100, { timeStamp: 0 });
    pointer("pointermove", 122, 100, { timeStamp: 5 });
    pointer("pointerup", 122, 100, { timeStamp: 10 });
    expect(scenes.active.selected).toBe(ball.model);
    expect(ball.body.velocity).toEqual(velocity);

    pointer("pointerdown", 120, 100, { timeStamp: 20 });
    pointer("pointermove", 180, 100, { timeStamp: 50 });
    pointer("pointerup", 180, 100, { timeStamp: 250 });
    expect(ball.body.velocity).toEqual(Vector.Zero);
    expect(ball.body.held).toBe(false);
  });

  it.each([true, false])("preserves velocity on a frozen drag (template %s)", (template) => {
    const { stage, scenes } = setup();
    const scene = scenes.create({ template });
    scenes.activate(scene.id);
    scene.paused = true;
    scenes.tool = "select";

    const velocity = new Vector(.1, -.2);
    const obj = scene.add("block", new Vector(3, 5), 1, velocity);
    const pointer = pointerEvents(stage);
    pointer("pointerdown", 205, 325, { timeStamp: 100 });
    pointer("pointermove", 265, 265, { timeStamp: 150 });
    expect(obj.body.velocity).toEqual(velocity);
    pointer("pointerup", 265, 265, { timeStamp: 155 });
    expect(obj.body.position).toEqual(new Vector(4, 6));
    expect(obj.body.velocity).toEqual(velocity);
    expect(obj.body.held).toBe(false);
  });

  it("keeps panning and zooming separate from placement and physical state", () => {
    const { stage, scenes, render, canvas } = setup();
    const { viewport } = render.current;
    const view = scenes.active;
    const state = view.capture();
    const from = { x: 280, y: 310 };
    const to = { x: 315, y: 300 };

    const pointer = pointerEvents(stage);
    for(const button of [0, 1]) {
      const options = { button, shiftKey: button === 0 };
      const point = viewport.toWorld(from);
      pointer("pointerdown", from.x, from.y, options);
      pointer("pointermove", to.x, to.y, options);
      pointer("pointerup", to.x, to.y, options);
      const projected = viewport.toScreen(point);
      expect(projected.x).toBeCloseTo(to.x, 10);
      expect(projected.y).toBeCloseTo(to.y, 10);
    }

    const cursor = viewport.toWorld(to);
    const wheel = new WheelEvent("wheel", {
      clientX: to.x,
      clientY: to.y,
      deltaY: -120,
      cancelable: true
    });
    canvas.element.dispatchEvent(wheel);
    expect(wheel.defaultPrevented).toBe(true);
    expect(viewport.zoom).toBeGreaterThan(1);
    expect(viewport.toWorld(to).x).toBeCloseTo(cursor.x);
    expect(viewport.toWorld(to).y).toBeCloseTo(cursor.y);
    scenes.activate(2);
    expect(render.current.viewport.zoom).toBe(1);
    scenes.activate(view.id);
    expect(render.current.viewport).toBe(viewport);
    expect(viewport.toWorld(to).x).toBeCloseTo(cursor.x);
    expect(view.capture()).toEqual(state);

    const snapshot = view.createSnapshot();
    view.restoreSnapshot(snapshot.id);
    expect(viewport.toWorld(to).x).toBeCloseTo(cursor.x);
    expect(viewport.toWorld(to).y).toBeCloseTo(cursor.y);
  });

  it("converts dragging to m/s, ignoring zero elapsed samples", () => {
    const { add, scenes, stage } = setup();
    const ball = add("ball", 120, 100);
    scenes.tool = "select";
    const pointer = pointerEvents(stage);
    pointer("pointerdown", 120, 100);
    pointer("pointermove", 125, 100);
    pointer("pointermove", 180, 100, { timeStamp: 100 });
    pointer("pointerup", 180, 100, { timeStamp: 101 });
    expect(ball.body.velocity.x).toBeCloseTo(10);
    expect(ball.body.velocity.y).toBe(0);
    expect(ball.body.held).toBe(false);
  });

  it("exchanges plain object settings without sharing mutable state", () => {
    const { add } = setup();
    const ball = add("ball", 120, 100);
    ball.model.applySettings({ name: "A", symbol: "a", mass: 1 });
    const draft = ball.model.getSettings();
    expect(draft).toStrictEqual({ name: "A", symbol: "a", mass: 1 });
    draft.name = "B";
    draft.mass = .25;
    expect(ball.model.getSettings()).toStrictEqual({ name: "A", symbol: "a", mass: 1 });
    ball.model.applySettings(draft);
    expect(ball.model.name).toBe("B");
    expect(ball.body.mass).toBe(.25);
    expect(() => ball.model.applySettings({ name: "C", symbol: "c", mass: 0 })).toThrow();
    expect(ball.model.getSettings()).toStrictEqual(draft);
  });

  it("applies the wall toggle without changing gravity or moving the body", () => {
    const { add, scenes, world } = setup();
    const ball = add("ball", 100, 100);
    const position = ball.body.position;
    const gravity = world.gravity;
    scenes.active.setEnvironment({ wallMode: false });
    expect(world.bounds).toBeNull();
    scenes.active.setEnvironment({ wallMode: true });
    expect(world.bounds.width).toBeCloseTo(16);
    expect(ball.body.position).toEqual(position);
    expect(world.gravity).toBe(gravity);
  });
});
