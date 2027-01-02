import type { Scene } from "../scene/scene";
import type { CanvasColors } from "./colors";
import type { Viewport } from "./viewport";

import * as PIXI from "pixi.js";

interface Tick {
  pixel: number
  value: number
  major: boolean
}

function ticks(length: number, origin: number, scale: number, step: number) {
  const spacing = step * scale;
  const start = Math.ceil(-origin / spacing);
  const result: Tick[] = [];
  const count = Math.ceil(length / spacing);
  if(!Number.isFinite(count) || count > length) return result;

  for(let index = 0; index <= count; index++) {
    const i = start + index;
    const pixel = origin + i * spacing;
    if(pixel > length) break;

    result.push({ pixel, value: i * step, major: i % 5 === 0 });
  }
  return result;
}

/** Redraw the static background only when the camera, theme or environment changes. */
export class Guides {
  public readonly background = new PIXI.Graphics();
  public readonly rulers = new PIXI.Container();
  private readonly _lines = new PIXI.Graphics();

  private readonly _labels: PIXI.Text[] = [];
  private _used = 0;

  public constructor() {
    this.background.eventMode = "none";
    this.rulers.eventMode = "none";
    this.rulers.addChild(this._lines);
  }

  public draw(view: Viewport, scene: Scene, colors: CanvasColors) {
    this.background.clear();
    this._lines.clear();
    this._used = 0;

    if(scene.view.grid || scene.view.rulers) {
      const {
        width,
        height,
        left,
        bottom,
        scale,
        gridStep
      } = view;
      const horizontal = ticks(width, left, scale, gridStep);
      const vertical = ticks(height, bottom, scale, gridStep);
      if(scene.view.grid) this._drawGrid(view, horizontal, vertical, colors);
      if(scene.view.rulers) this._drawRulers(view, horizontal, vertical, colors);
    }

    for(let i = this._used; i < this._labels.length; i++) {
      this._labels[i].visible = false;
    }
    this._drawBoundaries(view, !!scene.world.bounds, colors);
  }

  private _drawGrid(view: Viewport, xs: Tick[], ys: Tick[], colors: CanvasColors) {
    const grid = this.background;
    for(const major of [false, true]) {
      for(const { pixel, major: strong } of xs) {
        if(strong !== major) continue;
        grid.moveTo(pixel, 0).lineTo(pixel, view.height);
      }
      for(const { pixel, major: strong } of ys) {
        if(strong !== major) continue;
        grid.moveTo(0, pixel).lineTo(view.width, pixel);
      }
      grid.stroke({ width: 1, color: colors.wall, alpha: major ? .42 : .2 });
    }
  }

  private _drawRulers(view: Viewport, xs: Tick[], ys: Tick[], colors: CanvasColors) {
    const ruler = this._lines;
    const size = 22;
    ruler.rect(0, 0, view.width, size);
    ruler.rect(0, size, size, view.height - size);
    ruler.fill(colors.surface);
    ruler.moveTo(size, view.height).lineTo(size, size).lineTo(view.width, size);

    this._label("m", 11, 11, colors.ink);
    for(const { pixel, value, major } of xs) {
      if(pixel < size) continue;
      ruler.moveTo(pixel, size).lineTo(pixel, major ? 16 : 19);
      if(major) this._label(this._number(value), pixel, 9, colors.ink);
    }

    for(const { pixel, value, major } of ys) {
      if(pixel < size) continue;
      ruler.moveTo(size, pixel).lineTo(major ? 16 : 19, pixel);
      if(!major) continue;
      this._label(
        this._number(-value),
        9,
        pixel,
        colors.ink,
        true
      );
    }
    ruler.stroke({ width: 1, color: colors.wall });
  }

  private _number(value: number) {
    return String(Number(value.toPrecision(6)));
  }

  private _label(
    value: string,
    x: number,
    y: number,
    color: number,
    vertical = false
  ) {
    let label = this._labels[this._used];
    if(!label) {
      label = new PIXI.Text({
        anchor: .5,
        resolution: 2,
        style: { fontFamily: "Google Sans Code", fontSize: 11 }
      });
      this.rulers.addChild(label);
      this._labels.push(label);
    }
    label.position.set(Math.round(x), Math.round(y));
    label.rotation = vertical ? -Math.PI / 2 : 0;
    label.text = value;
    label.style.fill = color;
    label.visible = true;
    this._used++;
  }

  private _drawBoundaries(view: Viewport, walls: boolean, colors: CanvasColors) {
    const { bottom, left, width, bounds } = view;
    const ground = this.background;
    const right = left + bounds.width * view.scale;
    const top = bottom - bounds.height * view.scale;

    if(walls) {
      ground.moveTo(left, bottom)
        .lineTo(left, top)
        .lineTo(right, top)
        .lineTo(right, bottom)
        .stroke({ width: 1, color: colors.wall });
    }

    const start = walls ? Math.max(0, left) : 0;
    const end = walls ? Math.min(width, right) : width;
    if(start >= end || bottom < -10 || bottom > view.height + 2) return;

    ground.moveTo(start, bottom).lineTo(end, bottom);
    ground.stroke({ width: 4, color: colors.ink });
    for(let x = start + 9; x <= end; x += 10) {
      ground.moveTo(x, bottom).lineTo(x - 9, bottom + 9);
    }
    ground.stroke({ width: 2, color: colors.ink });
  }
}
