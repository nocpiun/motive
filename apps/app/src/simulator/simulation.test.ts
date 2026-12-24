// @vitest-environment node
import { describe, expect, it } from "vitest";

import { Vector, World } from "@motive/physics";

import { Simulation } from "./simulation";

const circle = { type: "circle", radius: .25 } as const;
const box = { type: "box", width: .5, height: .5 } as const;
const dt = 1 / 120;

describe("simulation clock", () => {
  it.each([30, 60, 120, 144])("reproduces free fall at %i FPS", (fps) => {
    const world = new World({ gravity: 10 });
    const simulation = new Simulation(world);
    const ball = world.addBody({ shape: circle, position: new Vector(1, 10) });

    for(let frame = 0; frame < fps; frame++) {
      simulation.advance(1 / fps);
    }

    expect(world.time).toBeCloseTo(1, 12);
    expect(ball.velocity.y).toBeCloseTo(-10, 10);
    expect(ball.position.y).toBeCloseTo(10 - 5 * (1 + dt), 10);
  });

  it.each([5, 10])("lands both masses together with g = %i", (gravity) => {
    const world = new World({ gravity, ground: true });
    const landing = new Map<number, number>();
    for(const mass of [1, 5]) {
      world.addBody({ mass, shape: circle, position: new Vector(mass, 5.25) });
    }
    for(let i = 0; i < 200; i++) {
      world.step(dt);
      for(const contact of world.contacts) {
        if(!landing.has(contact.a.mass)) landing.set(contact.a.mass, world.time);
      }
    }
    expect(landing.size).toBe(2);
    expect(landing.get(1)).toBe(landing.get(5));
    expect(Math.abs(landing.get(1) - Math.sqrt(10 / gravity))).toBeLessThanOrEqual(dt);
  });

  it("pauses without advancing new bodies or accumulating elapsed time", () => {
    const world = new World({ gravity: 10 });
    const simulation = new Simulation(world);
    simulation.paused = true;
    const ball = world.addBody({ shape: circle, position: new Vector(1, 10) });
    simulation.advance(5);
    expect(ball.position.y).toBe(10);
    expect(world.time).toBe(0);
    simulation.step();
    expect(world.time).toBe(dt);
    expect(simulation.paused).toBe(true);
    simulation.paused = false;
    simulation.advance(dt);
    expect(world.time).toBe(2 * dt);
  });

  it("replays the same ground impacts and mixed-body collisions after reset", () => {
    const world = new World({ gravity: 10, ground: true, bounds: { width: 8, height: 6 } });
    const simulation = new Simulation(world);
    world.addBody({ shape: circle, position: new Vector(1, 5), velocity: new Vector(2, 0) });
    world.addBody({ shape: box, position: new Vector(3, 5), mass: 2 });
    const run = (fps: number) => {
      simulation.reset();
      for(let i = 0; i < fps * 3; i++) {
        simulation.advance(1 / fps);
      }
      expect(world.time).toBeCloseTo(3, 10);
      return Array.from(world.bodies, (body) => [body.position, body.velocity]);
    };
    const result = run(30);
    for(const fps of [60, 120, 144]) {
      expect(run(fps)).toEqual(result);
    }
  });
});
