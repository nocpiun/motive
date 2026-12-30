import type { Body } from "@motive/physics";
import type { CanvasColors } from "./render/colors";

import * as PIXI from "pixi.js";

import { generateRandomID } from "@motive/core";
import { katexItalic } from "@motive/fonts";

import { Viewport } from "./render/viewport";

export type ObjectType = "ball" | "block";
export type Tool = ObjectType | "board" | "slope" | "rope" | "pole" | "spring" | "arc" | "fixed";

export interface ObjectSettings {
  name: string
  mass: number
}

/** A Pixi view and editable label for one physical body. Geometry is in metres. */
export class CanvasObject {
  public readonly id = generateRandomID();
  public readonly obj = new PIXI.Graphics();
  public readonly type: ObjectType;
  private readonly _label = new PIXI.Text({
    text: "",
    anchor: .5,
    style: { fontFamily: katexItalic.family, fontSize: 20 }
  });

  public constructor(public readonly body: Body, colors: CanvasColors) {
    this.type = body.shape.type === "circle" ? "ball" : "block";
    this.obj.eventMode = "static";
    this.obj.interactiveChildren = false;
    this.obj.addChild(this._label);
    this.setColors(colors);
  }

  public setColors(colors: CanvasColors) {
    const { shape, halfWidth, halfHeight } = this.body;
    const scale = Viewport.pixelsPerMeter;
    this._label.style.fill = colors.label;
    this.obj.clear();
    if(shape.type === "circle") {
      this.obj.circle(0, 0, shape.radius * scale).fill(colors.ink);
    } else {
      this.obj.rect(
        -halfWidth * scale,
        -halfHeight * scale,
        shape.width * scale,
        shape.height * scale
      ).fill(colors.wood);
    }
  }

  public draw(x: number, y: number, pixelsPerMeter: number) {
    this.obj.position.set(x, y);
    this.obj.scale.set(pixelsPerMeter / Viewport.pixelsPerMeter);
  }

  public get name() {
    return this._label.text;
  }

  public setName(name: string) {
    this._label.text = name;
  }

  public getSettings(): ObjectSettings {
    return { name: this.name, mass: this.body.mass };
  }

  public applySettings({ name, mass }: ObjectSettings) {
    if(typeof name !== "string" || typeof mass !== "number") {
      throw new TypeError("Invalid object settings.");
    }

    this.body.mass = mass;
    this.setName(name);
  }

  public dispose() {
    this.obj.destroy({ children: true });
  }
}
