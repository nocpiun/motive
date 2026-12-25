import { describe, expect, it } from "vitest";

import { Body } from "./body";
import { detectContact } from "./collision";
import { Force } from "./force";
import { Vector } from "./vector";
import { World } from "./world";

const circle = { type: "circle", radius: .25 } as const;
const box = { type: "box", width: .5, height: .5 } as const;
const dt = 1 / 120;

describe("narrow phase", () => {
  it("rejects empty space near box corners and reverses the corner normal", () => {
    const a = new Body({ shape: box, position: Vector.Zero });
    const b = new Body({ shape: circle, position: new Vector(.49, .49) });
    expect(detectContact(a, b)).toBeNull();
    b.position = new Vector(.4, .4);
    const hit = detectContact(a, b);
    expect(hit.point).toEqual(new Vector(.25, .25));
    expect(hit.normal.x).toBeCloseTo(Math.SQRT1_2);
    expect(hit.normal.y).toBeCloseTo(Math.SQRT1_2);
    expect(hit.penetration).toBeCloseTo(.25 - Math.SQRT2 * .15);
    expect(detectContact(b, a).normal).toEqual(Vector.reverse(hit.normal));
  });

  it("finds the nearest exit for a circle inside a box", () => {
    const a = new Body({ shape: box, position: Vector.Zero });
    const b = new Body({ shape: circle, position: new Vector(.2, 0) });
    const hit = detectContact(b, a);
    expect(hit.normal.x).toBe(-1);
    expect(hit.penetration).toBeCloseTo(.3);
  });
});

describe("impulse solver", () => {
  it("preserves tangential speed for a glancing hit at the start of a step", () => {
    const world = new World({ gravity: 0 });
    const a = world.addBody({
      shape: circle,
      position: Vector.Zero,
      velocity: new Vector(1, 2)
    });
    const b = world.addBody({ shape: circle, position: new Vector(.5, 0) });
    world.step(dt);
    expect(a.velocity.x).toBeCloseTo(0, 10);
    expect(a.velocity.y).toBeCloseTo(2, 10);
    expect(b.velocity.x).toBeCloseTo(1, 10);
    expect(b.velocity.y).toBeCloseTo(0, 10);
  });

  it.each([
    [circle, circle],
    [circle, box],
    [box, circle],
    [box, box]
  ])("conserves momentum and energy for unequal masses %j vs %j", (first, second) => {
    const world = new World({ gravity: 0 });
    const a = world.addBody({
      shape: first,
      mass: 3,
      position: Vector.Zero,
      velocity: new Vector(2, 0)
    });
    const b = world.addBody({ shape: second, mass: 1, position: new Vector(.5, 0) });
    world.step(dt);
    expect(a.velocity.x).toBeCloseTo(1);
    expect(b.velocity.x).toBeCloseTo(3);
    expect(b.position.x - a.position.x).toBeCloseTo(.5, 1);
  });

  it("separates overlapping bodies by inverse mass without bouncing them back together", () => {
    const world = new World({ gravity: 0 });
    const a = world.addBody({ shape: box, position: Vector.Zero, mass: 3 });
    const b = world.addBody({
      shape: box,
      position: new Vector(.3, 0),
      velocity: new Vector(1, 0)
    });
    world.step(dt);
    expect(a.position.x).toBeCloseTo(-(.2 - dt) / 4);
    expect(b.position.x - a.position.x).toBeCloseTo(.5);
    expect(a.velocity.x).toBe(0);
    expect(b.velocity.x).toBe(1);
  });

  it("handles simultaneous contacts without skipping an unrelated pair", () => {
    const world = new World({ gravity: 0 });
    const middle = world.addBody({ shape: circle, position: Vector.Zero });
    const right = world.addBody({
      shape: circle,
      position: new Vector(.5, 0),
      velocity: new Vector(-1, 0)
    });
    const left = world.addBody({
      shape: circle,
      position: new Vector(-.5, 0),
      velocity: new Vector(1, 0)
    });
    world.step(dt);
    expect(world.contacts).toHaveLength(2);
    expect(left.velocity.x).toBeCloseTo(-1, 5);
    expect(middle.velocity.x).toBeCloseTo(0, 5);
    expect(right.velocity.x).toBeCloseTo(1, 5);
  });

  it("prevents a fast thrown ball from passing through a block", () => {
    const world = new World({ gravity: 0 });
    const a = world.addBody({
      shape: circle,
      position: Vector.Zero,
      velocity: new Vector(240, 0)
    });
    const b = world.addBody({ shape: box, position: new Vector(1, 0) });
    world.step(dt);
    expect(a.velocity.x).toBeCloseTo(0);
    expect(b.velocity.x).toBeCloseTo(240);
    expect(a.position.x).toBeLessThan(b.position.x);
  });

  it.each([1, 5])("supports a resting stack with %i kg on top", (mass) => {
    const world = new World({ gravity: 10, ground: true });
    const lower = world.addBody({ shape: box, position: new Vector(0, .25) });
    const upper = world.addBody({ shape: box, position: new Vector(0, .75), mass });
    for(let i = 0; i < 600; i++) {
      world.step(dt);
    }
    expect(lower.position.y).toBeCloseTo(.25, 5);
    expect(upper.position.y).toBeCloseTo(.75, 5);
    expect(upper.velocity.y).toBeCloseTo(0, 4);
    expect(world.contacts.find((c) => c.b === "ground").normalImpulse / dt).toBeCloseTo((mass + 1) * 10, 3);
  });

  it("does not discard the impulses of very light bodies", () => {
    const world = new World({ gravity: 0 });
    const a = world.addBody({
      shape: circle,
      position: Vector.Zero,
      velocity: new Vector(1, 0),
      mass: 1e-13
    });
    const b = world.addBody({ shape: circle, position: new Vector(.5, 0), mass: 1e-13 });
    world.step(dt);
    expect(a.velocity.x).toBeCloseTo(0);
    expect(b.velocity.x).toBeCloseTo(1);
  });

  it("does not drift when static friction balances an applied force", () => {
    const world = new World({ gravity: 10, ground: true, friction: .3 });
    const block = world.addBody({ shape: box, position: new Vector(0, .25) });
    block.forces.set("push", new Force(2, 0));
    for(let i = 0; i < 240; i++) {
      world.step(dt);
    }
    expect(block.position.x).toBeCloseTo(0, 10);
    expect(block.velocity.x).toBeCloseTo(0, 10);
    expect(world.contacts[0].tangentImpulse / dt).toBeCloseTo(2);
  });

  it("uses ground restitution only on approach and keeps the rebound when friction stops sliding", () => {
    const world = new World({ gravity: 0, ground: true, groundRestitution: .5 });
    const a = world.addBody({
      shape: circle,
      position: new Vector(0, .25),
      velocity: new Vector(.01, -2)
    });
    world.step(dt);
    expect(a.velocity.x).toBeCloseTo(0);
    expect(a.velocity.y).toBeCloseTo(1);
    world.step(dt);
    expect(a.velocity.y).toBeCloseTo(1);
    expect(world.contacts).toHaveLength(0);
  });

  it("responds to two walls at a corner and allows motion away from them", () => {
    const world = new World({ gravity: 0, bounds: { width: 1, height: 1 } });
    const a = world.addBody({
      shape: circle,
      position: new Vector(.75, .75),
      velocity: new Vector(2, 2)
    });
    world.step(dt);
    expect(a.velocity).toEqual(new Vector(-2, -2));
    world.step(dt);
    expect(a.velocity).toEqual(new Vector(-2, -2));
  });
});
