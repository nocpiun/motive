import type { SceneObject } from "./scene-object";

import {
  type Bounds,
  Force,
  type Point,
  type Shape,
  Vector,
  type World
} from "@motive/physics";

import { type Environment, readEnvironment } from "./environment";

interface SavedForce {
  name: string
  value: Point
}

export interface SavedObject {
  readonly id: string
  readonly name: string
  readonly symbol: string
  readonly mass: number
  readonly shape: Shape
  readonly position: Point
  readonly velocity: Point
  readonly acceleration?: Point
  readonly forces: readonly SavedForce[]
}

export interface SceneState {
  readonly time: number
  readonly environment: Environment
  readonly bounds: Bounds
  readonly objects: readonly SavedObject[]
}

export interface Snapshot {
  readonly id: number
  readonly name: string
  readonly time: number
}

export function saveObject(obj: SceneObject): SavedObject {
  const { body } = obj;
  const forces: SavedForce[] = [];
  for(const [name, value] of body.forces) {
    // Gravity is derived from mass and the scene on the next step.
    if(name !== "gravity") forces.push({ name, value: { ...value } });
  }

  return {
    id: obj.id,
    name: obj.name,
    symbol: obj.symbol,
    mass: body.mass,
    shape: { ...body.shape },
    position: { ...body.position },
    velocity: { ...body.velocity },
    acceleration: { ...body.acceleration },
    forces
  };
}

/** Save physical quantities only. Display objects, contacts and held pointers are transient. */
export function captureScene(
  world: World,
  bounds: Bounds,
  objects: Iterable<SceneObject>
): SceneState {
  return {
    time: world.time,
    environment: readEnvironment(world),
    bounds: { ...bounds },
    objects: Array.from(objects, saveObject)
  };
}

export function restoreBody(world: World, state: SavedObject) {
  const { shape, mass, position, velocity } = state;
  // New experiments and pasted objects have no previous physical step.
  const previous = world.time > 0 ? state.acceleration : undefined;
  const body = world.addBody({
    shape: { ...shape },
    mass,
    position: new Vector(position.x, position.y),
    velocity: new Vector(velocity.x, velocity.y),
    lastAcceleration: previous ? new Vector(previous.x, previous.y) : Vector.Zero
  });

  for(const { name, value } of state.forces) {
    body.forces.set(name, new Force(value.x, value.y));
  }
  return body;
}
