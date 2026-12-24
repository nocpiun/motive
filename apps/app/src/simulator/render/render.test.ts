import type { Canvas } from "@/ui/canvas/canvas";

import * as PIXI from "pixi.js";
import { afterEach, describe, expect, it } from "vitest";

import { Emitter } from "@motive/core";
import { Form } from "@motive/ui";
import { Vector } from "@motive/physics";
import { Settings } from "@/common/settings";

import { Render } from "./render";

function setup() {
  const load = new Emitter<PIXI.Application>();
  const resize = new Emitter<void>();
  const canvas = { width: 800, height: 800, onLoad: load.event, onResize: resize.event };
  const stage = new PIXI.Container();
  const ticker = new PIXI.Ticker();
  ticker.lastTime = 0;
  const render = new Render(canvas as Canvas);
  load.fire({ stage, ticker, screen: new PIXI.Rectangle(0, 0, 800, 800) } as PIXI.Application);
  const cleanup = () => {
    render.dispose();
    ticker.destroy();
    stage.destroy();
  };
  cleanups.push(cleanup);
  return { render, stage, ticker, world: render.simulation.world, canvas, resize };
}

const cleanups: (() => void)[] = [];
afterEach(() => {
  for(const cleanup of cleanups.splice(0)) {
    cleanup();
  }
});

describe("Pixi simulation adapter", () => {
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
    const { render, ticker, world, resize, canvas } = setup();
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
      stage.emit(event, { target: ball.obj, global: { x, y: 100 }, pointerId: 1, button: 0, timeStamp });
    };
    drag("pointerdown", 120, 0);
    drag("pointermove", 125, 0);
    drag("pointermove", 180, 100);
    drag("pointerup", 180, 101);
    expect(ball.body.velocity).toEqual(new Vector(10, 0));
    expect(ball.body.held).toBe(false);
  });

  it("keeps edited masses numeric and refuses zero or empty input", () => {
    const { render } = setup();
    const ball = render.addObject("ball", 120, 100);
    const form = new Form(document.body);
    form.registerList(ball.getSettingsList());
    const input = form.element.querySelector<HTMLInputElement>("#mass input");
    for(const value of ["0", "", "-1", "1", ".25"]) {
      input.value = value;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      const items = form.submit();
      if(Number(value) <= 0) {
        expect(items).toBeNull();
        expect(ball.body.mass).toBe(1);
      } else {
        ball.applySettings(items);
        expect(ball.body.mass).toBe(Number(value));
      }
    }
    form.dispose();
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
