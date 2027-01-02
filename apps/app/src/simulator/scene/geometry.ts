import {
  Body,
  type Bounds,
  detectContact,
  type Point,
  type Shape,
  Vector,
  type World
} from "@motive/physics";

export function fits(shape: Shape, bounds: Bounds | null) {
  if(!bounds) return true;

  if(shape.type === "circle") {
    return shape.radius * 2 <= Math.min(bounds.width, bounds.height);
  }
  return shape.width <= bounds.width && shape.height <= bounds.height;
}

/** Manual edits respect the ground even when the side walls and ceiling are off. */
export function constrain(point: Point, shape: Shape, bounds: Bounds | null) {
  const halfWidth = shape.type === "circle" ? shape.radius : shape.width / 2;
  const halfHeight = shape.type === "circle" ? shape.radius : shape.height / 2;
  let x = point.x;
  let y = Math.max(point.y, halfHeight);
  if(bounds) {
    x = Math.max(halfWidth, Math.min(x, bounds.width - halfWidth));
    y = Math.min(y, bounds.height - halfHeight);
  }

  if(point instanceof Vector && point.x === x && point.y === y) return point;
  return new Vector(x, y);
}

/** Touching a surface is valid. Keep a small tolerance for floating-point drift. */
function obstacle(world: World, candidate: Body) {
  for(const body of world.bodies) {
    const contact = detectContact(candidate, body);
    if(contact && contact.penetration > 1e-10) return body;
  }
}

/** Prefer the right, then the left. Each obstacle lets us skip a whole span. */
export function pastePosition(world: World, shape: Shape, original: Point) {
  const { bounds } = world;
  const center = constrain(original, shape, bounds);
  const candidate = new Body({ shape, position: center });
  const half = candidate.halfWidth;

  for(const direction of [1, -1]) {
    let x = center.x + direction * half * 2;
    while(!bounds || (x >= half && x <= bounds.width - half)) {
      candidate.position = new Vector(x, center.y);
      const hit = obstacle(world, candidate);
      if(!hit) return candidate.position;

      const next = hit.position.x + direction * (hit.halfWidth + half);
      if((next - x) * direction <= 0) break;
      x = next;
    }
  }

  // Overlap is allowed. Prefer a free row when the current one is full.
  const height = candidate.halfHeight * 2;
  for(const y of [center.y + height, center.y - height]) {
    candidate.position = constrain({ x: center.x, y }, shape, bounds);
    if(!obstacle(world, candidate)) return candidate.position;
  }
  return constrain({ x: center.x + half * 2, y: center.y }, shape, bounds);
}
