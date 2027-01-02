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
  /** Observation from the last completed step, when resuming a recorded world. */
  lastAcceleration?: Vector
  mass?: number
}

/** Position is the centre of mass in metres. The positive y axis points up. */
export class Body {
  private _shape: Shape;
  public readonly forces = new ForceCollection();
  public position: Vector;
  public velocity: Vector;
  public held = false;
  private _mass: number;
  private _initialPosition: Vector;
  private _initialVelocity: Vector;
  private _beforeStep = Vector.Zero;
  private _acceleration: Vector;

  public constructor(options: BodyOptions) {
    const { shape, position, velocity = Vector.Zero, mass = 1 } = options;
    this.resize(shape);
    this.position = position;
    this.velocity = velocity;
    this._acceleration = options.lastAcceleration ?? Vector.Zero;
    this.saveInitialState();
    this.mass = mass;
  }

  public get shape() {
    return this._shape;
  }

  public get halfWidth() {
    return this.shape.type === "circle" ? this.shape.radius : this.shape.width / 2;
  }

  public get halfHeight() {
    return this.shape.type === "circle" ? this.shape.radius : this.shape.height / 2;
  }

  public resize(shape: Shape) {
    const dimensions = shape.type === "circle" ? [shape.radius] : [shape.width, shape.height];
    for(const value of dimensions) {
      if(!Number.isFinite(value) || value / 2 <= 0) {
        throw new RangeError("Invalid body dimensions.");
      }
    }

    this._shape = { ...shape };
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

  /** Average acceleration over the last step, including contact impulses. */
  public get acceleration() {
    return this._acceleration;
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
    this._acceleration = Vector.Zero;
  }

  public applyImpulse(impulse: Vector) {
    if(this.held) return;
    const delta = Vector.multiplyScalar(impulse, this.inverseMass);
    this.velocity = Vector.add(this.velocity, delta);
  }

  public integrateVelocity(dt: number, gravity: number) {
    this._beforeStep = this.velocity;
    this.forces.set("gravity", new Force(0, -this.mass * gravity));
    if(this.held) return;
    const acceleration = this.forces.getSum().getAccelerate(this.mass);
    this.velocity = Vector.add(this.velocity, Vector.multiplyScalar(acceleration, dt));
  }

  public finishStep(dt: number) {
    const change = Vector.sub(this.velocity, this._beforeStep);
    this._acceleration = Vector.multiplyScalar(change, 1 / dt);
  }

  public move(dt: number) {
    if(this.held) return;
    this.position = Vector.add(this.position, Vector.multiplyScalar(this.velocity, dt));
  }
}
