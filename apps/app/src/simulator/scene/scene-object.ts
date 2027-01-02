import type { Body, Shape } from "@motive/physics";
import type { Scene } from "./scene";

import { Disposable, Emitter, generateRandomID } from "@motive/core";

export type ObjectType = "ball" | "block";
export type Tool = ObjectType | "board" | "slope" | "rope" | "pole" | "spring" | "arc" | "fixed";

export interface ObjectSettings {
  name: string
  symbol: string
  mass: number
}

export function defaultShape(type: ObjectType): Shape {
  if(type === "ball") return { type: "circle", radius: .25 };
  return { type: "box", width: .5, height: .5 };
}

/** An object's identity survives rebuilding its graphics or restoring a snapshot. */
export class SceneObject extends Disposable {
  private readonly _onDidChange = this._register(new Emitter<void>());

  public constructor(
    private readonly _scene: Scene,
    public readonly body: Body,
    public readonly id = generateRandomID(),
    private _name = "",
    private _symbol = "m"
  ) {
    super();
  }

  public get type(): ObjectType {
    return this.body.shape.type === "circle" ? "ball" : "block";
  }

  public get name() {
    return this._name;
  }

  public get symbol() {
    return this._symbol;
  }

  public getSettings(): ObjectSettings {
    return { name: this.name, symbol: this.symbol, mass: this.body.mass };
  }

  public applySettings({ name, symbol, mass }: ObjectSettings) {
    if(typeof name !== "string" || typeof symbol !== "string") {
      throw new TypeError("Invalid object settings.");
    }
    name = name.trim();
    if(!name || this._scene.objectNameTaken(this, name)) return;
    if(name === this.name && symbol === this.symbol && mass === this.body.mass) return;

    this.body.mass = mass;
    this._name = name;
    this._symbol = symbol;
    this._onDidChange.fire();
  }

  /** Drag samples stay transient until the pointer is released. */
  public finishDrag() {
    this.body.held = false;
    this._onDidChange.fire();
  }

  public get onDidChange() {
    return this._onDidChange.event;
  }
}
