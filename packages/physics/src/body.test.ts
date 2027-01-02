import { expect, it } from "vitest";

import { Body } from "./body";
import { Vector } from "./vector";
import { World } from "./world";

it("changes collision extents without invalidating the body on a rejected edit", () => {
  const body = new Body({
    shape: { type: "box", width: 1, height: 2 },
    position: new Vector(4, 5)
  });
  const shape = { type: "box", width: 3, height: 4 } as const;
  body.resize(shape);
  expect(body.halfWidth).toBe(1.5);
  expect(body.halfHeight).toBe(2);
  expect(() => body.resize({ ...shape, height: 0 })).toThrow(RangeError);
  expect(body.shape).toEqual(shape);
  expect(body.position).toEqual(new Vector(4, 5));
});

it("includes contact impulses in measured acceleration", () => {
  const world = new World({ gravity: 10, ground: true });
  const ball = world.addBody({
    shape: { type: "circle", radius: .25 },
    position: new Vector(1, .25)
  });

  world.step(.01);
  expect(ball.acceleration.y).toBeCloseTo(0);
  ball.position = new Vector(1, 2);
  world.step(.01);
  expect(ball.acceleration.y).toBeCloseTo(-10);
  ball.position = new Vector(1, .25);
  ball.velocity = new Vector(0, -5);
  world.step(.01);
  expect(ball.acceleration.y).toBeGreaterThan(500);
});
