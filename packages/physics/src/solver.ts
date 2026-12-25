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

/** Accumulated impulses let adjacent contacts share load without adding bounce on each pass. */
export function solveContacts(contacts: Contact[], settings: ContactSettings, dt: number) {
  const constraints = contacts.map((hit) => {
    const { a, normal } = hit;
    const b = typeof hit.b === "string" ? null : hit.b;
    const mass = 1 / (a.inverseMass + (b?.inverseMass ?? 0));
    const incoming = Vector.sub(a.velocity, b?.velocity ?? Vector.Zero).multiply(normal);
    const initial = Vector.sub(b?.position ?? Vector.Zero, a.position).multiply(normal);
    const ground = hit.b === "ground";
    let restitution = settings.restitution;
    if(ground) {
      restitution = a.shape.type === "box" ? 0 : settings.groundRestitution;
    }
    const threshold = ground ? settings.bounceThreshold : 0;
    const target = incoming > threshold ? restitution * incoming : 0;
    const tangent = new Vector(-normal.y, normal.x);
    return {
      hit,
      a,
      b,
      mass,
      tangent,
      target,
      separation: initial + hit.penetration
    };
  });

  for(let pass = 0; pass < maxPasses; pass++) {
    let changed = false;
    for(const {
      hit,
      a,
      b,
      mass,
      tangent,
      target,
      separation
    } of constraints) {
      const { normal } = hit;
      const speed = Vector.sub(b?.velocity ?? Vector.Zero, a.velocity).multiply(normal);
      const next = Math.max(0, hit.normalImpulse + mass * (target - speed));
      const delta = next - hit.normalImpulse;
      if(Math.abs(delta) > mass * speedTolerance) {
        const impulse = Vector.multiplyScalar(normal, delta);
        a.applyImpulse(Vector.reverse(impulse));
        b?.applyImpulse(impulse);
        hit.normalImpulse = next;
        changed = true;
      }

      // Coulomb friction is limited by the supporting impulse of this step.
      if(hit.b === "ground") {
        const limit = settings.friction * hit.normalImpulse;
        const desired = hit.tangentImpulse + mass * a.velocity.multiply(tangent);
        const friction = Math.max(-limit, Math.min(desired, limit));
        const change = friction - hit.tangentImpulse;
        if(Math.abs(change) > mass * speedTolerance) {
          const impulse = Vector.multiplyScalar(tangent, -change);
          a.applyImpulse(impulse);
          // Undo the tangential drift of a supported body under a static load.
          if(target === 0) shift(a, Vector.multiplyScalar(impulse, dt));
          hit.tangentImpulse = friction;
          changed = true;
        }
      }

      // Correct overlap without changing kinetic energy.
      const distance = Vector.sub(b?.position ?? Vector.Zero, a.position).multiply(normal);
      if(separation - distance > 1e-10) {
        const correction = Vector.multiplyScalar(normal, mass * (separation - distance));
        shift(a, Vector.reverse(correction));
        if(b) shift(b, correction);
        changed = true;
      }
    }
    if(!changed) break;
  }
}
