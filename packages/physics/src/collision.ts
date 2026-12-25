import type { Body } from "./body";

import { Vector } from "./vector";

/** The normal points from A towards B. Static planes have zero inverse mass. */
export interface Contact {
  a: Body
  b: Body | "ground" | "left" | "right" | "ceiling"
  normal: Vector
  point: Vector
  penetration: number
  normalImpulse: number
  tangentImpulse: number
}

const tolerance = 1e-10;

function contact(
  a: Body,
  b: Contact["b"],
  normal: Vector,
  point: Vector,
  depth: number
): Contact {
  return {
    a,
    b,
    normal,
    point,
    penetration: Math.max(depth, 0),
    normalImpulse: 0,
    tangentImpulse: 0
  };
}

function circles(a: Body, b: Body, dt: number): Contact | null {
  const delta = Vector.sub(b.position, a.position);
  const radius = a.halfWidth + b.halfWidth;
  const distance = delta.length;
  if(distance > radius + tolerance) return null;

  // Find the normal at first contact, before tangential motion rotates it.
  const travel = Vector.multiplyScalar(Vector.sub(b.velocity, a.velocity), dt);
  const start = Vector.sub(delta, travel);
  const speedSq = travel.multiply(travel);
  const gap = start.multiply(start) - radius * radius;
  const approach = -start.multiply(travel);
  let fraction = 1;
  if(speedSq > 0 && approach > 0) {
    const discriminant = Math.max(0, approach * approach - speedSq * gap);
    fraction = Math.min(1, Math.max(0, (approach - Math.sqrt(discriminant)) / speedSq));
  }
  let normal = Vector.add(start, Vector.multiplyScalar(travel, fraction)).getUnitVector();
  if(normal.isZero()) normal = Vector.sub(a.velocity, b.velocity).getUnitVector();
  if(normal.isZero()) normal = new Vector(1, 0);

  const remainingTime = dt * (1 - fraction);
  const travelAfterImpact = Vector.multiplyScalar(a.velocity, remainingTime);
  const center = Vector.sub(a.position, travelAfterImpact);
  const point = Vector.add(center, Vector.multiplyScalar(normal, a.halfWidth));
  return contact(
    a,
    b,
    normal,
    point,
    radius - delta.multiply(normal)
  );
}

function boxes(a: Body, b: Body, overlapX: number, overlapY: number): Contact {
  const dx = b.position.x - a.position.x;
  const dy = b.position.y - a.position.y;
  const sx = dx < 0 ? -1 : 1;
  const sy = dy < 0 ? -1 : 1;
  const left = Math.max(a.position.x - a.halfWidth, b.position.x - b.halfWidth);
  const right = Math.min(a.position.x + a.halfWidth, b.position.x + b.halfWidth);
  const bottom = Math.max(a.position.y - a.halfHeight, b.position.y - b.halfHeight);
  const top = Math.min(a.position.y + a.halfHeight, b.position.y + b.halfHeight);
  const point = new Vector((left + right) / 2, (bottom + top) / 2);

  if(overlapX < overlapY) return contact(
    a,
    b,
    new Vector(sx, 0),
    point,
    overlapX
  );
  return contact(
    a,
    b,
    new Vector(0, sy),
    point,
    overlapY
  );
}

function circleBox(circle: Body, box: Body): Contact | null {
  const offset = Vector.sub(circle.position, box.position);
  const x = Math.max(-box.halfWidth, Math.min(offset.x, box.halfWidth));
  const y = Math.max(-box.halfHeight, Math.min(offset.y, box.halfHeight));
  const closest = new Vector(x, y);
  const delta = Vector.sub(closest, offset);
  const distance = delta.length;
  const radius = circle.halfWidth;

  if(distance > radius + tolerance) return null;
  if(distance > 0) {
    return contact(
      circle,
      box,
      delta.getUnitVector(),
      Vector.add(box.position, closest),
      radius - distance
    );
  }

  // Centre inside the box. Push the circle out through the nearest face.
  const gapX = box.halfWidth - Math.abs(x);
  const gapY = box.halfHeight - Math.abs(y);
  let normal: Vector;
  if(gapX < gapY) {
    normal = new Vector(x < 0 ? 1 : -1, 0);
  } else {
    normal = new Vector(0, y < 0 ? 1 : -1);
  }

  const gap = Math.min(gapX, gapY);
  const point = Vector.sub(circle.position, Vector.multiplyScalar(normal, gap));
  return contact(
    circle,
    box,
    normal,
    point,
    radius + gap
  );
}

export function detectContact(a: Body, b: Body, dt = 0): Contact | null {
  const x = a.halfWidth + b.halfWidth - Math.abs(b.position.x - a.position.x);
  const y = a.halfHeight + b.halfHeight - Math.abs(b.position.y - a.position.y);
  if(x < -tolerance || y < -tolerance || (a.held && b.held)) return null;

  if(a.shape.type === "circle") {
    return b.shape.type === "circle" ? circles(a, b, dt) : circleBox(a, b);
  }
  if(b.shape.type === "box") return boxes(a, b, x, y);

  const hit = circleBox(b, a);
  if(!hit) return null;
  return contact(
    a,
    b,
    Vector.reverse(hit.normal),
    hit.point,
    hit.penetration
  );
}

export interface Bounds {
  width: number
  height: number
}

export function detectBoundaries(
  body: Body,
  ground: boolean,
  bounds: Bounds | null,
  contacts: Contact[]
) {
  if(body.held) return;
  const { x, y } = body.position;
  const { halfWidth, halfHeight } = body;

  if(ground && y <= halfHeight + tolerance) {
    contacts.push(contact(
      body,
      "ground",
      new Vector(0, -1),
      new Vector(x, 0),
      halfHeight - y
    ));
  }
  if(!bounds) return;
  if(x <= halfWidth + tolerance) {
    contacts.push(contact(
      body,
      "left",
      new Vector(-1, 0),
      new Vector(0, y),
      halfWidth - x
    ));
  }
  if(x + halfWidth >= bounds.width - tolerance) {
    contacts.push(contact(
      body,
      "right",
      new Vector(1, 0),
      new Vector(bounds.width, y),
      x + halfWidth - bounds.width
    ));
  }
  if(y + halfHeight >= bounds.height - tolerance) {
    contacts.push(contact(
      body,
      "ceiling",
      new Vector(0, 1),
      new Vector(x, bounds.height),
      y + halfHeight - bounds.height
    ));
  }
}
