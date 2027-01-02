import type { Body } from "./body";

import { describe, expect, it } from "vitest";

import { Vector } from "./vector";
import { Force } from "./force";
import { World } from "./world";

const circle = { type: "circle", radius: .25 } as const;
const box = { type: "box", width: .5, height: .5 } as const;
const dt = 1 / 120;

describe("world inputs", () => {
  it.each([0, -1, Infinity, NaN])("rejects a mass of %d without corrupting the scene", (mass) => {
    const world = new World();
    const body = world.addBody({ shape: box, position: Vector.Zero });
    expect(() => {
      body.mass = mass;
    }).toThrow(RangeError);
    expect(body.mass).toBe(1);
    expect(() => world.addBody({ shape: circle, position: Vector.Zero, mass })).toThrow(RangeError);
    expect(world.bodies.size).toBe(1);
  });

  it("removes a deleted body from contacts before the next step", () => {
    const world = new World({ gravity: 0 });
    const a = world.addBody({ shape: box, position: Vector.Zero });
    const b = world.addBody({ shape: circle, position: new Vector(0, .5) });
    world.step(dt);
    expect(world.contacts).toHaveLength(1);
    world.removeBody(b);
    expect(world.contacts).toHaveLength(0);
    expect(Array.from(world.bodies)).toEqual([a]);
  });

  it("clears bodies and transient contacts at a saved simulation time", () => {
    const world = new World({ gravity: 0 });
    world.addBody({ shape: box, position: Vector.Zero });
    world.addBody({ shape: circle, position: new Vector(0, .5) });
    world.step(dt);

    expect(() => world.clear(-1)).toThrow(RangeError);
    expect(world.bodies.size).toBe(2);
    expect(world.contacts).toHaveLength(1);

    world.clear(1.25);
    expect(world.bodies.size).toBe(0);
    expect(world.contacts).toHaveLength(0);
    expect(world.time).toBe(1.25);
    expect(world.gravity).toBe(0);
  });
});

describe("external forces and contact impulses", () => {
  it("applies named forces continuously and impulses only once", () => {
    const world = new World({ gravity: 2 });
    const body = world.addBody({ mass: 2, shape: box, position: Vector.Zero });
    body.forces.set("push", new Force(4, 0));
    body.applyImpulse(new Vector(2, 0));
    world.step(.1);
    expect(body.velocity).toEqual(new Vector(1.2, -.2));
    body.forces.remove("push");
    body.mass = 4;
    world.gravity = 3;
    world.step(.1);
    expect(body.velocity).toEqual(new Vector(1.2, -.5));
    expect(body.forces.get("gravity")).toEqual(new Force(0, -12));
  });

  it("drops contact friction immediately on leaving the ground", () => {
    const world = new World({ gravity: 10, ground: true, friction: .3 });
    const ball = world.addBody({ shape: circle, position: new Vector(0, .25), velocity: new Vector(5, 0) });
    world.step(dt);
    expect(ball.velocity.x).toBeCloseTo(5 - 3 * dt);
    expect(world.contacts[0].normalImpulse / dt).toBeCloseTo(10);
    ball.position = new Vector(0, 2);
    ball.velocity = new Vector(5, 0);
    world.step(dt);
    expect(world.contacts).toHaveLength(0);
    expect(ball.velocity.x).toBe(5);
    expect(ball.velocity.y).toBeCloseTo(-10 * dt);
  });

  it("solves all bodies at the same instant regardless of insertion order", () => {
    function run(order: string) {
      const world = new World({ gravity: 0 });
      const bodies = new Map<string, Body>();
      for(const name of order) {
        bodies.set(name, world.addBody({
          shape: circle,
          position: new Vector(name === "A" ? 0 : .5 + dt, 0),
          velocity: new Vector(name === "A" ? 1 : 0, 0)
        }));
      }
      world.step(dt);
      expect(world.contacts).toHaveLength(1);
      expect(bodies.get("B").velocity.x).toBeCloseTo(1);
      return ["A", "B"].map((key) => [bodies.get(key).position, bodies.get(key).velocity]);
    }
    expect(run("AB")).toEqual(run("BA"));
  });
});
