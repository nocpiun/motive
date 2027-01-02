import type { IDisposable } from "@motive/core";
import type { Scene } from "../scene/scene";
import type { SceneObject } from "../scene/scene-object";
import type { CanvasColors } from "./colors";

import * as PIXI from "pixi.js";

import { CanvasObject } from "../object";
import { Viewport } from "./viewport";

/** Only display resources live here. Closing a tab cannot clear its physical world. */
export class RenderScene implements IDisposable {
  public readonly layer = new PIXI.Container();
  public readonly objects = new Map<SceneObject, CanvasObject>();
  public readonly viewport: Viewport;

  private readonly _selection = new PIXI.Graphics();
  private _colors: CanvasColors;

  public constructor(
    public readonly scene: Scene,
    width: number,
    height: number,
    colors: CanvasColors
  ) {
    this.viewport = new Viewport(width, height, scene.bounds);
    this._colors = colors;
    this._selection.eventMode = "none";
    this.layer.addChild(this._selection);
  }

  public sync() {
    const { objects, bounds } = this.scene;
    const { width, height } = this.viewport.bounds;
    if(bounds.width !== width || bounds.height !== height) {
      this.viewport.fit(bounds);
    }

    for(const [model, view] of this.objects) {
      if(objects.get(model.id) === model) continue;
      this.objects.delete(model);
      view.dispose();
    }

    for(const model of objects.values()) {
      if(this.objects.has(model)) continue;
      const view = new CanvasObject(model, this._colors);
      this.objects.set(model, view);
      this.layer.addChild(view.container);
    }
    this.layer.addChild(this._selection);
  }

  public setColors(colors: CanvasColors) {
    this._colors = colors;
    for(const obj of this.objects.values()) {
      obj.setColors(colors);
    }
  }

  public draw() {
    for(const obj of this.objects.values()) {
      obj.draw(this.viewport);
    }
    this._drawSelection();
  }

  private _drawSelection() {
    const selected = this.scene.selected;
    const outline = this._selection.clear();
    if(!selected) return;
    const { body } = selected;
    const { x, y } = this.viewport.toScreen(body.position);
    const width = body.halfWidth * this.viewport.scale + 3;
    const height = body.halfHeight * this.viewport.scale + 3;
    if(body.shape.type === "circle") {
      outline.circle(x, y, width);
    } else {
      outline.rect(x - width, y - height, width * 2, height * 2);
    }
    outline.stroke({ width: 2, color: this._colors.selection });
  }

  public dispose() {
    this.objects.clear();
    this.layer.destroy({ children: true });
  }
}
