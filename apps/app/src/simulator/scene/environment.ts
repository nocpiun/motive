import type { Bounds, World } from "@motive/physics";

export interface Environment {
  wallMode: boolean
  gravity: number
  friction: number
  damping: number
  stableVelocity: number
}

export const defaultEnvironment: Readonly<Environment> = {
  wallMode: true,
  gravity: 9.8,
  friction: .3,
  damping: .9,
  stableVelocity: 5
};

export function readEnvironment(world: World): Environment {
  return {
    wallMode: world.bounds !== null,
    gravity: world.gravity,
    friction: world.friction,
    damping: world.groundRestitution,
    stableVelocity: world.bounceThreshold
  };
}

export function validEnvironment(values: Environment) {
  const {
    gravity,
    friction,
    damping,
    stableVelocity,
    wallMode
  } = values;
  const numbers = [gravity, friction, damping, stableVelocity];
  return numbers.every((n) => Number.isFinite(n) && n >= 0)
    && damping <= 1
    && typeof wallMode === "boolean";
}

export function applyEnvironment(
  world: World,
  bounds: Bounds,
  values: Environment
) {
  if(!validEnvironment(values)) throw new RangeError("Invalid scene environment.");
  const {
    gravity,
    friction,
    damping,
    stableVelocity,
    wallMode
  } = values;

  world.gravity = gravity;
  world.friction = friction;
  world.groundRestitution = damping;
  world.bounceThreshold = stableVelocity;
  world.bounds = wallMode ? bounds : null;
}
