import type { Shape } from "@motive/physics";
import type { CanvasColors } from "./render/colors";
import type { SceneObject } from "./scene/scene-object";

import * as PIXI from "pixi.js";

import { katexItalic } from "@motive/fonts";

import { Viewport } from "./render/viewport";

/** The geometry is cached in display units. The model always uses metres. */
export class CanvasObject {
  public readonly container = new PIXI.Container();
  public readonly graphic = new PIXI.Graphics();
  public readonly label = new PIXI.Text({
    text: "",
    anchor: .5,
    style: { fontFamily: katexItalic.family, fontSize: 20 }
  });
  private _shape: Shape;
  private _colors: CanvasColors;

  public constructor(public readonly model: SceneObject, colors: CanvasColors) {
    this.container.eventMode = "none";
    this.container.addChild(this.graphic, this.label);
    this.setColors(colors);
  }

  public get body() {
    return this.model.body;
  }

  public setColors(colors: CanvasColors) {
    this._colors = colors;
    this.label.style.fill = colors.label;
    this._updateShape();
  }

  private _updateShape() {
    const { shape, halfWidth, halfHeight } = this.body;
    const scale = Viewport.pixelsPerMeter;
    this._shape = shape;
    this.graphic.clear();

    if(shape.type === "circle") {
      this.graphic.circle(0, 0, shape.radius * scale).fill(this._colors.ink);
    } else {
      this.graphic.rect(
        -halfWidth * scale,
        -halfHeight * scale,
        shape.width * scale,
        shape.height * scale
      ).fill(this._colors.wood);
    }
  }

  public draw(view: Viewport) {
    if(this._shape !== this.body.shape) this._updateShape();
    const { x, y } = view.toScreen(this.body.position);
    this.container.position.set(x, y);
    this.container.scale.set(view.scale / Viewport.pixelsPerMeter);

    if(this.label.text !== this.model.symbol) {
      this.label.text = this.model.symbol;
    }
    const available = Math.min(
      this.body.halfWidth * 1.65 / Math.max(1, this.model.symbol.length * .55),
      this.body.halfHeight * 1.65
    );
    this.label.scale.set(Math.min(1, available * Viewport.pixelsPerMeter / 20));
  }

  public dispose() {
    this.container.destroy({ children: true });
  }
}
