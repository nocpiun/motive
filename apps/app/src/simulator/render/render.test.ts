import type { Canvas } from "@/ui/canvas/canvas";

import * as PIXI from "pixi.js";
import { afterEach, describe, expect, it } from "vitest";

import { Emitter } from "@motive/core";
import { Vector } from "@motive/physics";
import { Settings } from "@/common/settings";
import { applyTheme, isDarkMode } from "@/common/theme";

import { darkColors, lightColors } from "./colors";
import { Render } from "./render";

function setup(loadImmediately = true) {
  const load = new Emitter<PIXI.Application>();
  const resize = new Emitter<void>();
  const canvas = { width: 800, height: 800, onLoad: load.event, onResize: resize.event };
  const stage = new PIXI.Container();
  const ticker = new PIXI.Ticker();
  ticker.lastTime = 0;
  const render = new Render(canvas as Canvas);
  const init = () => load.fire({
    stage,
    ticker,
    screen: new PIXI.Rectangle(0, 0, 800, 800)
  } as PIXI.Application);
  if(loadImmediately) init();
  const cleanup = () => {
    render.dispose();
    ticker.destroy();
    stage.destroy();
  };
  cleanups.push(cleanup);
  return {
    init,
    render,
    stage,
    ticker,
    world: render.simulation.world,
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
    const { render, world } = setup();
    try {
      render.pause();
      const ball = render.addObject("ball", 120, 100);
      ball.setName("A");
      render.step();
      const position = ball.body.position;
      const label = ball.obj.children[0] as PIXI.Text;
      expect(label.style.fill).toBe(lightColors.label);

      render.showScene(2);
      const block = render.addObject("block", 200, 300);
      applyTheme(true);
      expect(label.style.fill).toBe(darkColors.label);
      expect(block.obj.context.fillStyle.color).toBe(darkColors.wood);
      const second = render.addObject("ball", 250, 200);
      expect(second.obj.context.fillStyle.color).toBe(darkColors.ink);

      render.showScene(1);
      expect(ball.obj.context.fillStyle.color).toBe(darkColors.ink);
      expect(ball.obj.children[0]).toBe(label);
      expect(ball.name).toBe("A");
      expect(ball.body.position).toBe(position);
      expect(render.isPaused).toBe(true);
      expect(world.time).toBeCloseTo(1 / 120);
      applyTheme(false);
      expect(ball.obj.context.fillStyle.color).toBe(lightColors.ink);
      expect(block.obj.context.fillStyle.color).toBe(lightColors.wood);
    } finally {
      applyTheme(original);
    }
  });

  it("keeps objects, time and pause state in their own scenes", () => {
    const { render, ticker, world } = setup();
    const ball = render.addObject("ball", 100, 100);
    ball.setName("A");
    render.pause();
    render.step();
    const position = ball.body.position;
    const layer = ball.obj.parent;

    render.showScene(2);
    expect(layer.parent).toBeNull();
    expect(render.getObjects()).toHaveLength(0);
    expect(render.isPaused).toBe(false);
    const second = render.simulation.world;
    const block = render.addObject("block", 200, 100);
    ticker.update(100);
    expect(second.time).toBeCloseTo(.1);
    expect(world.time).toBeCloseTo(1 / 120);

    render.showScene(1);
    ticker.update(300);
    expect(render.simulation.world).toBe(world);
    expect(render.isPaused).toBe(true);
    expect(render.getObjects()).toHaveLength(1);
    expect(render.getObjects()[0]).toBe(ball);
    expect(layer.parent).toBe(render.container);
    expect(ball.name).toBe("A");
    expect(ball.body.position).toBe(position);
    expect(second.time).toBeCloseTo(.1);

    render.clearObjects();
    render.showScene(2);
    expect(render.getObjects()[0]).toBe(block);
    expect(render.isPaused).toBe(false);
    ticker.update(400);
    expect(second.time).toBeCloseTo(.2);
  });

  it("can change scenes before load and suspend the last closed scene", () => {
    const { render, init, ticker, world } = setup(false);
    render.pause();
    render.showScene(2);
    const second = render.simulation.world;
    render.showScene(null);
    init();
    ticker.update(500);
    expect(render.container.visible).toBe(false);
    expect(second.time).toBe(0);

    render.showScene(2);
    ticker.update(600);
    expect(render.container.visible).toBe(true);
    expect(second.time).toBeCloseTo(.1);
    render.showScene(1);
    expect(render.simulation.world).toBe(world);
    expect(render.isPaused).toBe(true);
  });

  it("cancels dragging on switch and releases all scenes on disposal", () => {
    const { render, stage, ticker } = setup();
    render.setMouseMode(true);
    const boundary = new PIXI.EventBoundary(stage);
    const down = (target: PIXI.Container) => {
      const event = new PIXI.FederatedPointerEvent(boundary);
      event.target = target;
      event.global.set(120, 100);
      event.pointerId = 1;
      event.button = 0;
      stage.emit("pointerdown", event);
    };

    const ball = render.addObject("ball", 120, 100);
    down(ball.obj);
    expect(ball.body.held).toBe(true);
    render.showScene(2);
    expect(ball.body.held).toBe(false);
    down(ball.obj);
    expect(ball.body.held).toBe(false);

    const block = render.addObject("block", 120, 100);
    down(block.obj);
    expect(block.body.held).toBe(true);
    expect(ticker.count).toBe(1);
    expect(stage.listenerCount("pointerdown")).toBe(1);

    render.dispose();
    expect(block.body.held).toBe(false);
    expect(block.obj.destroyed).toBe(true);
    expect(ball.obj.destroyed).toBe(true);
    expect(stage.listenerCount("pointerdown")).toBe(0);
    expect(ticker.count).toBe(0);
  });

  it.each([30, 60, 120, 144])("uses elapsed seconds from a real %i Hz ticker", (fps) => {
    const { render, ticker, world } = setup();
    world.gravity = 10;
    const ball = render.addObject("ball", 100, 100);
    const text = ball.obj.children[0];
    for(let i = 1; i <= fps; i++) {
      ticker.update(i * 1000 / fps);
    }

    expect(world.time).toBeCloseTo(1, 10);
    expect(ball.body.velocity.y).toBeCloseTo(-10, 10);
    expect(ball.obj.y).toBeCloseTo(402.5, 6);
    expect(ball.obj.children[0]).toBe(text);
  });

  it("can draw, resize and edit a paused scene without advancing it", () => {
    const {
      render,
      ticker,
      world,
      resize,
      canvas
    } = setup();
    render.pause();
    const block = render.addObject("block", 400, 400);
    const position = block.body.position;
    const bounds = world.bounds;
    block.setName("M");
    ticker.update(100);
    expect(world.time).toBe(0);
    expect(block.obj.y).toBe(400);
    canvas.width = 400;
    resize.fire();
    expect(block.body.position).toBe(position);
    expect(world.bounds).toBe(bounds);
    expect(block.obj.x).toBe(200);
    render.step();
    expect(world.time).toBeCloseTo(1 / 120);
    expect(block.obj.y).toBeGreaterThan(587.5);
    render.refresh();
    expect(world.time).toBe(0);
    expect(block.body.position).toEqual(position);
    expect(block.body.velocity).toEqual(Vector.Zero);
    expect(render.isPaused).toBe(true);
  });

  it("releases removed objects, pointer listeners and the ticker callback", () => {
    const { render, stage, world, ticker } = setup();
    const count = stage.listenerCount("pointermove");
    for(let i = 0; i < 100; i++) {
      render.addObject("ball", i * 3, 100);
    }
    const first = render.getObjects()[0];
    render.clearObjects();
    expect(first.obj.destroyed).toBe(true);
    expect(world.bodies.size).toBe(0);
    expect(stage.listenerCount("pointermove")).toBe(count);
    render.dispose();
    expect(stage.listenerCount("pointermove")).toBe(0);
    expect(stage.listenerCount("pointerup")).toBe(0);
    expect(ticker.count).toBe(0);
  });

  it("converts dragging to m/s, ignoring zero elapsed samples", () => {
    const { render, stage } = setup();
    const ball = render.addObject("ball", 120, 100);
    render.setMouseMode(true);
    const drag = (event: string, x: number, timeStamp: number) => {
      stage.emit(event, {
        target: ball.obj,
        global: { x, y: 100 },
        pointerId: 1,
        button: 0,
        timeStamp
      });
    };
    drag("pointerdown", 120, 0);
    drag("pointermove", 125, 0);
    drag("pointermove", 180, 100);
    drag("pointerup", 180, 101);
    expect(ball.body.velocity).toEqual(new Vector(10, 0));
    expect(ball.body.held).toBe(false);
  });

  it("exchanges plain object settings without sharing mutable state", () => {
    const { render } = setup();
    const ball = render.addObject("ball", 120, 100);
    ball.setName("A");
    const draft = ball.getSettings();
    expect(draft).toStrictEqual({ name: "A", mass: 1 });
    draft.name = "B";
    draft.mass = .25;
    expect(ball.getSettings()).toStrictEqual({ name: "A", mass: 1 });
    ball.applySettings(draft);
    expect(ball.name).toBe("B");
    expect(ball.body.mass).toBe(.25);
    expect(() => ball.applySettings({ name: "C", mass: 0 })).toThrow();
    expect(ball.getSettings()).toStrictEqual(draft);
  });

  it("applies the wall toggle without changing gravity or moving the body", () => {
    const { render, world } = setup();
    const ball = render.addObject("ball", 100, 100);
    const position = ball.body.position;
    const gravity = world.gravity;
    const settings = Settings.get();
    const initial = settings.getValue("wallMode");
    settings.setValue("wallMode", false);
    expect(world.bounds).toBeNull();
    settings.setValue("wallMode", true);
    expect(world.bounds.width).toBeCloseTo(800 / 60);
    expect(ball.body.position).toEqual(position);
    expect(world.gravity).toBe(gravity);
    settings.setValue("wallMode", initial);
  });
});
