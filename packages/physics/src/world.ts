import { Body, type BodyOptions } from "./body";
import { type Bounds, type Contact, detectBoundaries, detectContact } from "./collision";
import { type ContactSettings, solveContacts } from "./solver";

export interface WorldOptions extends ContactSettings {
  gravity: number
  ground: boolean
  bounds: Bounds | null
}

// Sort by the left edge for the sweep, using physical state to break ties.
function compareBodies(a: Body, b: Body) {
  const leftA = a.position.x - a.halfWidth;
  const leftB = b.position.x - b.halfWidth;

  return leftA - leftB
    || a.position.y - b.position.y
    || a.velocity.x - b.velocity.x
    || a.velocity.y - b.velocity.y
    || a.mass - b.mass;
}

export class World implements WorldOptions {
  public gravity = 9.81;
  public ground = false;
  public bounds: Bounds | null = null;
  public restitution = 1;
  public groundRestitution = .9;
  public bounceThreshold = .5;
  public friction = .3;

  private readonly _bodies = new Set<Body>();
  private readonly _contacts: Contact[] = [];
  private _time = 0;

  public constructor(options: Partial<WorldOptions> = {}) {
    Object.assign(this, options);
  }

  public get time() {
    return this._time;
  }

  public get bodies(): ReadonlySet<Body> {
    return this._bodies;
  }

  /** Contacts solved during the last fixed step, including transient impacts. */
  public get contacts(): readonly Contact[] {
    return this._contacts;
  }

  public addBody(options: BodyOptions) {
    const body = new Body(options);
    this._bodies.add(body);
    return body;
  }

  public removeBody(body: Body) {
    this._bodies.delete(body);
    for(let i = this._contacts.length - 1; i >= 0; i--) {
      const { a, b } = this._contacts[i];
      if(a === body || b === body) this._contacts.splice(i, 1);
    }
  }

  /** Remove the old bodies and contacts before loading a scene at a given time. */
  public clear(time = 0) {
    if(!Number.isFinite(time) || time < 0) {
      throw new RangeError("Expected a non-negative time in seconds.");
    }
    this._bodies.clear();
    this._contacts.length = 0;
    this._time = time;
  }

  public reset() {
    for(const body of this._bodies) {
      body.reset();
    }
    this._contacts.length = 0;
    this._time = 0;
  }

  public step(dt: number) {
    if(!Number.isFinite(dt) || dt <= 0) {
      throw new RangeError("Expected a positive step in seconds.");
    }

    this._contacts.length = 0;
    const bodies = Array.from(this._bodies);
    let fastest = 0;
    let smallest = Infinity;
    for(const body of bodies) {
      body.integrateVelocity(dt, this.gravity);
      fastest = Math.max(fastest, body.velocity.length);
      smallest = Math.min(smallest, body.halfWidth, body.halfHeight);
    }

    // Limit travel between contact checks, but keep a bounded cost for extreme throws.
    const travel = fastest * dt;
    const substeps = Math.min(32, Math.max(1, Math.ceil(travel / smallest)));
    for(let i = 0; i < substeps; i++) {
      this._moveAndCollide(bodies, dt / substeps);
    }
    for(const body of bodies) {
      body.finishStep(dt);
    }
    this._time += dt;
  }

  private _moveAndCollide(bodies: Body[], dt: number) {
    for(const body of bodies) {
      body.move(dt);
    }

    const contacts: Contact[] = [];
    bodies.sort(compareBodies);
    for(let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      detectBoundaries(a, this.ground, this.bounds, contacts);

      const right = a.position.x + a.halfWidth;
      for(let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j];
        if(b.position.x - b.halfWidth > right + 1e-10) break;

        const hit = detectContact(a, b, dt);
        if(hit) contacts.push(hit);
      }
    }

    if(!contacts.length) return;
    solveContacts(contacts, this, dt);
    for(const hit of contacts) {
      this._contacts.push(hit);
    }
  }
}
