import type { Body } from "./body";
import type { Contact } from "./collision";

import { Vector } from "./vector";

export interface ContactSettings {
  restitution: number
  groundRestitution: number
  bounceThreshold: number
  friction: number
}

// Stop on a velocity change, not an absolute impulse, so light bodies still collide.
const speedTolerance = 1e-10;
const maxPasses = 64;

function shift(body: Body, impulse: Vector) {
  if(body.held) return;
  body.position = Vector.add(body.position, Vector.multiplyScalar(impulse, body.inverseMass));
}

interface Constraint {
  hit: Contact
  b: Body | null
  mass: number
  tangent: Vector
  target: number
  separation: number
}

function createConstraint(hit: Contact, settings: ContactSettings): Constraint {
  const { a, normal } = hit;
  const b = typeof hit.b === "string" ? null : hit.b;
  const mass = 1 / (a.inverseMass + (b?.inverseMass ?? 0));
  const incoming = Vector.sub(a.velocity, b?.velocity ?? Vector.Zero).multiply(normal);
  const initial = Vector.sub(b?.position ?? Vector.Zero, a.position).multiply(normal);

  let restitution = settings.restitution;
  let threshold = 0;
  if(hit.b === "ground") {
    restitution = a.shape.type === "box" ? 0 : settings.groundRestitution;
    threshold = settings.bounceThreshold;
  }

  return {
    hit,
    b,
    mass,
    tangent: new Vector(-normal.y, normal.x),
    target: incoming > threshold ? restitution * incoming : 0,
    separation: initial + hit.penetration
  };
}

function solveNormal({ hit, b, mass, target }: Constraint) {
  const { a, normal } = hit;
  const relative = Vector.sub(b?.velocity ?? Vector.Zero, a.velocity);
  const speed = relative.multiply(normal);
  const next = Math.max(0, hit.normalImpulse + mass * (target - speed));
  const delta = next - hit.normalImpulse;
  if(Math.abs(delta) <= mass * speedTolerance) return false;

  const impulse = Vector.multiplyScalar(normal, delta);
  a.applyImpulse(Vector.reverse(impulse));
  b?.applyImpulse(impulse);
  hit.normalImpulse = next;
  return true;
}

function solveFriction(constraint: Constraint, friction: number, dt: number) {
  const { hit, mass, tangent, target } = constraint;
  if(hit.b !== "ground") return false;

  // Coulomb friction is limited by the supporting impulse of this step.
  const limit = friction * hit.normalImpulse;
  const desired = hit.tangentImpulse + mass * hit.a.velocity.multiply(tangent);
  const next = Math.max(-limit, Math.min(desired, limit));
  const delta = next - hit.tangentImpulse;
  if(Math.abs(delta) <= mass * speedTolerance) return false;

  const impulse = Vector.multiplyScalar(tangent, -delta);
  hit.a.applyImpulse(impulse);
  hit.tangentImpulse = next;

  // Undo the tangential drift of a supported body under a static load.
  if(target === 0) shift(hit.a, Vector.multiplyScalar(impulse, dt));
  return true;
}

// Correct overlap without changing kinetic energy.
function correctOverlap({ hit, b, mass, separation }: Constraint) {
  const { a, normal } = hit;
  const relative = Vector.sub(b?.position ?? Vector.Zero, a.position);
  const overlap = separation - relative.multiply(normal);
  if(overlap <= 1e-10) return false;

  const correction = Vector.multiplyScalar(normal, mass * overlap);
  shift(a, Vector.reverse(correction));
  if(b) shift(b, correction);
  return true;
}

/** Share the load across contacts without adding bounce on each pass. */
export function solveContacts(
  contacts: Contact[],
  settings: ContactSettings,
  dt: number
) {
  const constraints = contacts.map((hit) => createConstraint(hit, settings));

  for(let pass = 0; pass < maxPasses; pass++) {
    let changed = false;
    for(const constraint of constraints) {
      if(solveNormal(constraint)) changed = true;
      if(solveFriction(constraint, settings.friction, dt)) changed = true;
      if(correctOverlap(constraint)) changed = true;
    }
    if(!changed) break;
  }
}
