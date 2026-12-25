import { Force, ForceCollection } from "./force";
import { Vector } from "./vector";

interface Circle {
  readonly type: "circle"
  readonly radius: number
}

interface Box {
  readonly type: "box"
  readonly width: number
  readonly height: number
}

export type Shape = Circle | Box;

export interface BodyOptions {
  shape: Shape
  position: Vector
  velocity?: Vector
  mass?: number
}

/** Position is the centre of mass in metres. The positive y axis points up. */
export class Body {
  public readonly shape: Shape;
  public readonly halfWidth: number;
  public readonly halfHeight: number;
  public readonly forces = new ForceCollection();
  public position: Vector;
  public velocity: Vector;
  public held = false;
  private _mass: number;
  private _initialPosition: Vector;
  private _initialVelocity: Vector;

  public constructor({ shape, position, velocity = Vector.Zero, mass = 1 }: BodyOptions) {
    this.shape = shape;
    this.position = position;
    this.velocity = velocity;
    this.saveInitialState();
    this.mass = mass;

    this.halfWidth = shape.type === "circle" ? shape.radius : shape.width / 2;
    this.halfHeight = shape.type === "circle" ? shape.radius : shape.height / 2;
    for(const extent of [this.halfWidth, this.halfHeight]) {
      if(!Number.isFinite(extent) || extent <= 0) throw new RangeError("Invalid body dimensions.");
    }
  }

  public get mass() {
    return this._mass;
  }

  public set mass(value: number) {
    if(!Number.isFinite(value) || value <= 0 || !Number.isFinite(1 / value)) {
      throw new RangeError("Mass must be a finite positive number.");
    }
    this._mass = value;
  }

  public get inverseMass() {
    return this.held ? 0 : 1 / this._mass;
  }

  public saveInitialState() {
    this._initialPosition = this.position;
    this._initialVelocity = this.velocity;
  }

  public reset() {
    this.position = this._initialPosition;
    this.velocity = this._initialVelocity;
    this.held = false;
  }

  public applyImpulse(impulse: Vector) {
    if(this.held) return;
    const delta = Vector.multiplyScalar(impulse, this.inverseMass);
    this.velocity = Vector.add(this.velocity, delta);
  }

  public integrateVelocity(dt: number, gravity: number) {
    this.forces.set("gravity", new Force(0, -this.mass * gravity));
    if(this.held) return;
    const acceleration = this.forces.getSum().getAccelerate(this.mass);
    this.velocity = Vector.add(this.velocity, Vector.multiplyScalar(acceleration, dt));
  }

  public move(dt: number) {
    if(this.held) return;
    this.position = Vector.add(this.position, Vector.multiplyScalar(this.velocity, dt));
  }
}
